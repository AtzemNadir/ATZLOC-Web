#!/usr/bin/env python3
"""Validate development.json before publishing (stdlib only).

Usage: python3 tools/check_data.py [path]   -> exit 0 when valid, 1 with a list of problems.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
from pathlib import Path

STATUSES = {"planned", "in_progress", "implemented", "verified", "available"}
EVIDENCE_REQUIRED = {"verified", "available"}
LANGS = ("en", "hu")
ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,63}$")
# Public payload must not leak internal tracker details or personal data.
FORBIDDEN = [
    (re.compile(r"\b[A-Z]{2,10}-\d+\b"), "internal ticket key"),
    (re.compile(r"jira|atlassian|confluence", re.I), "internal tracker reference"),
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"), "e-mail address"),
    (re.compile(r"/home/|[A-Z]:\\\\"), "local file path"),
    (re.compile(r"\b(alpha|alfa)\b.{0,40}\b20\d\d-\d\d-\d\d", re.I), "release date promise"),
]


def _date(value: object) -> dt.date | None:
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        return None
    try:
        return dt.date.fromisoformat(value)
    except ValueError:
        return None


def _texts(obj: object, where: str, errors: list[str], *, key: str) -> None:
    value = obj.get(key) if isinstance(obj, dict) else None
    if not isinstance(value, dict):
        errors.append(f"{where}: '{key}' must be an object with en and hu")
        return
    for lang in LANGS:
        text = value.get(lang)
        if not isinstance(text, str) or not text.strip():
            errors.append(f"{where}: '{key}.{lang}' is missing or empty")
    extra = set(value) - set(LANGS)
    if extra:
        errors.append(f"{where}: '{key}' has unknown languages {sorted(extra)}")


def _link(item: dict, where: str, errors: list[str]) -> None:
    if "link" not in item:
        return
    link = item["link"]
    if not isinstance(link, dict) or not isinstance(link.get("url"), str) or not link["url"].startswith("https://"):
        errors.append(f"{where}: 'link.url' must be an https:// URL")
        return
    _texts(link, where, errors, key="label")


def validate(data: object, today: dt.date | None = None) -> list[str]:
    today = today or dt.date.today()
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["top level must be an object"]
    if data.get("schema") != 1:
        errors.append("'schema' must be 1")
    updated = _date(data.get("updated"))
    if updated is None:
        errors.append("'updated' must be a valid YYYY-MM-DD date")
    elif updated > today:
        errors.append("'updated' is in the future")
    ids: set[str] = set()

    roadmap = data.get("roadmap")
    if not isinstance(roadmap, list) or not roadmap:
        errors.append("'roadmap' must be a non-empty list")
        roadmap = []
    for index, item in enumerate(roadmap):
        where = f"roadmap[{index}]"
        if not isinstance(item, dict):
            errors.append(f"{where}: must be an object")
            continue
        item_id = item.get("id")
        if not isinstance(item_id, str) or not ID_RE.match(item_id):
            errors.append(f"{where}: invalid id")
        elif item_id in ids:
            errors.append(f"{where}: duplicate id '{item_id}'")
        else:
            ids.add(item_id)
        status = item.get("status")
        if status not in STATUSES:
            errors.append(f"{where}: status must be one of {sorted(STATUSES)}")
        if status in EVIDENCE_REQUIRED:
            # A verified/available state needs a public description of the evidence behind it.
            _texts(item, where, errors, key="evidence")
        if "date" in item:
            errors.append(f"{where}: roadmap items must not carry dates (no unapproved release dates)")
        _texts(item, where, errors, key="title")
        _texts(item, where, errors, key="description")
        _link(item, where, errors)

    current = data.get("current")
    roadmap_ids = {item.get("id") for item in roadmap if isinstance(item, dict)}
    if current not in roadmap_ids:
        errors.append("'current' must name a roadmap id")
    else:
        status = next(item.get("status") for item in roadmap if isinstance(item, dict) and item.get("id") == current)
        if status != "in_progress":
            errors.append("'current' milestone must have status in_progress")

    devlog = data.get("devlog")
    if not isinstance(devlog, list):
        errors.append("'devlog' must be a list")
        devlog = []
    previous: dt.date | None = None
    for index, entry in enumerate(devlog):
        where = f"devlog[{index}]"
        if not isinstance(entry, dict):
            errors.append(f"{where}: must be an object")
            continue
        entry_id = entry.get("id")
        if not isinstance(entry_id, str) or not ID_RE.match(entry_id):
            errors.append(f"{where}: invalid id")
        elif entry_id in ids:
            errors.append(f"{where}: duplicate id '{entry_id}'")
        else:
            ids.add(entry_id)
        date = _date(entry.get("date"))
        if date is None:
            errors.append(f"{where}: 'date' must be a valid YYYY-MM-DD date")
        else:
            if date > today:
                errors.append(f"{where}: date is in the future")
            if previous is not None and date > previous:
                errors.append(f"{where}: devlog must be ordered newest first")
            previous = date
        _texts(entry, where, errors, key="title")
        _texts(entry, where, errors, key="body")
        _link(entry, where, errors)

    payload = json.dumps(data, ensure_ascii=False)
    for pattern, label in FORBIDDEN:
        match = pattern.search(payload)
        if match:
            errors.append(f"public payload contains {label}: {match.group(0)!r}")
    return errors


def main(argv: list[str]) -> int:
    path = Path(argv[1]) if len(argv) > 1 else Path(__file__).resolve().parent.parent / "development.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        print(f"FAIL {path}: {error}")
        return 1
    errors = validate(data)
    for error in errors:
        print(f"FAIL {error}")
    if not errors:
        print(f"OK {path.name}: {len(data['roadmap'])} milestones, {len(data['devlog'])} devlog entries")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
