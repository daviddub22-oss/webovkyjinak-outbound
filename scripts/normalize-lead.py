#!/usr/bin/env python3
"""Validate and normalize outbound lead JSON (single file with leads array)."""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

ALLOWED_SEGMENTS = {"penzion", "kadernictvi", "autoservis", "jine"}
ALLOWED_STATUS = {
    "new",
    "qualified",
    "rejected",
    "mock_ready",
    "contacted",
    "replied",
    "no_reply",
    "demo_live",
    "call_booked",
    "won",
    "lost",
    "opt_out",
    "do_not_contact",
    "closed_no_reply",
}
SLUG_RE = re.compile(r"^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$")


def slugify(name: str, city: str = "") -> str:
    raw = f"{name}-{city}".strip("-")
    normalized = unicodedata.normalize("NFKD", raw)
    ascii_only = normalized.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", ascii_only.lower()).strip("-")
    slug = re.sub(r"-{2,}", "-", slug)[:40].strip("-")
    return slug or "demo"


def priority_from_score(score: int | None) -> str | None:
    if score is None:
        return None
    if score >= 16:
        return "A"
    if score >= 12:
        return "B"
    if score >= 8:
        return "C"
    return "D"


def validate_lead(lead: dict) -> list[str]:
    errors: list[str] = []
    for field in ("id", "segment", "name", "status", "created_at"):
        if not lead.get(field):
            errors.append(f"missing required field: {field}")
    if lead.get("segment") and lead["segment"] not in ALLOWED_SEGMENTS:
        errors.append(f"invalid segment: {lead['segment']}")
    if lead.get("status") and lead["status"] not in ALLOWED_STATUS:
        errors.append(f"invalid status: {lead['status']}")
    score = lead.get("score")
    if score is not None and not (0 <= int(score) <= 20):
        errors.append("score must be 0-20")
    slug = lead.get("slug")
    if slug and not SLUG_RE.match(slug):
        errors.append(f"invalid slug: {slug}")
    return errors


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: normalize-lead.py <path-to-json>", file=sys.stderr)
        return 2

    path = Path(sys.argv[1])
    data = json.loads(path.read_text(encoding="utf-8"))
    leads = data.get("leads")
    if not isinstance(leads, list):
        print("JSON must contain 'leads' array", file=sys.stderr)
        return 1

    all_errors: list[str] = []
    for lead in leads:
        errs = validate_lead(lead)
        all_errors.extend(f"{lead.get('id', '?')}: {e}" for e in errs)
        if not lead.get("slug") and lead.get("name"):
            lead["slug"] = slugify(lead["name"], lead.get("city", ""))
        if lead.get("score") is not None and not lead.get("priority"):
            lead["priority"] = priority_from_score(int(lead["score"]))

    if all_errors:
        for line in all_errors:
            print(line, file=sys.stderr)
        return 1

    print(json.dumps(data, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())