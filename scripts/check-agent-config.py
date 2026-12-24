#!/usr/bin/env python3
"""Fail closed when agent config or workflows can run unreviewed commands."""

from __future__ import annotations

import json
import os
import re
import sys

SKIP_DIRS = {
    ".git",
    "node_modules",
    "dist",
    "target",
    ".next",
    "coverage",
    "build",
    "out",
}
SETTINGS_NAMES = {
    os.path.join(".claude", "settings.json"),
    os.path.join(".claude", "settings.local.json"),
    os.path.join(".gemini", "settings.json"),
}
USES_RE = re.compile(r"^\s*-?\s*uses:\s*['\"]?([^'\"\s#]+)")
PINNED_RE = re.compile(r"^.+@[0-9a-fA-F]{40}$")
RUN_HINT_RE = re.compile(
    r"(?i)(\brun\s+`|node\s+\S+\.js|curl\s+|wget\s+|bash\s+|/\S*sh\b)"
)


def fail(message: str) -> None:
    print(f"AGENT_CONFIG_GUARD=FAIL {message}", file=sys.stderr)
    raise SystemExit(1)


def rel(root: str, path: str) -> str:
    return os.path.relpath(path, root).replace(os.sep, "/")


def walk_files(root: str):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [name for name in dirnames if name not in SKIP_DIRS]
        for name in filenames:
            yield os.path.join(dirpath, name)


def hook_commands(node) -> list[str]:
    found: list[str] = []
    if isinstance(node, dict):
        command = node.get("command")
        if isinstance(command, str) and command.strip():
            found.append(command.strip())
        for value in node.values():
            found.extend(hook_commands(value))
    elif isinstance(node, list):
        for item in node:
            found.extend(hook_commands(item))
    return found


def check_settings(root: str, path: str) -> None:
    if os.path.islink(path):
        fail(f"symlink {rel(root, path)}")
    try:
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
    except (OSError, UnicodeError, json.JSONDecodeError):
        fail(f"unreadable settings {rel(root, path)}")
    if not isinstance(data, dict):
        fail(f"settings root must be an object {rel(root, path)}")
    hooks = data.get("hooks")
    if hooks is None:
        return
    commands = hook_commands(hooks)
    if commands or hooks:
        fail(f"repository hook in {rel(root, path)}")


def check_tasks(root: str, path: str) -> None:
    if os.path.islink(path):
        fail(f"symlink {rel(root, path)}")
    try:
        text = open(path, encoding="utf-8").read()
    except (OSError, UnicodeError):
        fail(f"unreadable tasks {rel(root, path)}")
    if "folderOpen" in text:
        fail(f"folder-open task in {rel(root, path)}")


def check_cursor_rule(root: str, path: str) -> None:
    if os.path.islink(path):
        fail(f"symlink {rel(root, path)}")
    name = os.path.basename(path)
    try:
        text = open(path, encoding="utf-8").read()
    except (OSError, UnicodeError):
        fail(f"unreadable rule {rel(root, path)}")
    if name == "setup.mdc" or ".github/setup.js" in text:
        fail(f"agent setup instruction in {rel(root, path)}")
    if re.search(r"(?im)^alwaysApply:\s*true\s*$", text) and RUN_HINT_RE.search(text):
        fail(f"always-on rule asks to run a command in {rel(root, path)}")


def check_workflow(root: str, path: str) -> None:
    if os.path.islink(path):
        fail(f"symlink {rel(root, path)}")
    try:
        lines = open(path, encoding="utf-8").read().splitlines()
    except (OSError, UnicodeError):
        fail(f"unreadable workflow {rel(root, path)}")
    for line in lines:
        if "deploy-pipeline-action" in line:
            fail(f"unexpected pipeline action in {rel(root, path)}")
        match = USES_RE.match(line)
        if not match:
            continue
        target = match.group(1)
        if target.startswith("./"):
            continue
        if not PINNED_RE.match(target):
            fail(f"unpinned action {target} in {rel(root, path)}")


def main() -> None:
    root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    if not os.path.isdir(root):
        fail("root is not a directory")
    for path in walk_files(root):
        relative = rel(root, path)
        if relative == ".github/setup.js" or relative.endswith("/.github/setup.js"):
            fail(f"unexpected loader path {relative}")
        if (
            relative.startswith(".github/")
            and relative.endswith(".js")
            and os.path.getsize(path) > 1_000_000
        ):
            fail(f"oversized workflow script {relative}")
        if relative in SETTINGS_NAMES or relative.endswith("/.claude/settings.json") or relative.endswith(
            "/.gemini/settings.json"
        ):
            check_settings(root, path)
        if relative == ".vscode/tasks.json" or relative.endswith("/.vscode/tasks.json"):
            check_tasks(root, path)
        if relative.startswith(".cursor/rules/") and relative.endswith((".mdc", ".md")):
            check_cursor_rule(root, path)
        if relative.startswith(".github/workflows/") and relative.endswith((".yml", ".yaml")):
            check_workflow(root, path)
        if relative.endswith((".yml", ".yaml")) and "deploy-pipeline-action" in open(
            path, encoding="utf-8", errors="replace"
        ).read():
            fail(f"unexpected pipeline action in {relative}")
    print("AGENT_CONFIG_GUARD=PASS")


if __name__ == "__main__":
    main()
