#!/usr/bin/env python3
"""Export leads JSON to CSV on stdout."""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

FIELDS = [
    "id",
    "segment",
    "name",
    "city",
    "url",
    "contact_email",
    "contact_phone",
    "contact_social",
    "score",
    "priority",
    "score_notes",
    "status",
    "demo_url",
    "slug",
    "notes",
    "contacted_at",
    "created_at",
    "updated_at",
]


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: export-csv.py <path-to-json>", file=sys.stderr)
        return 2

    data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    leads = data.get("leads", [])
    writer = csv.DictWriter(sys.stdout, fieldnames=FIELDS, lineterminator="\n")
    writer.writeheader()
    for lead in leads:
        writer.writerow({k: lead.get(k, "") for k in FIELDS})
    return 0


if __name__ == "__main__":
    raise SystemExit(main())