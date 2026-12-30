#!/usr/bin/env python3
"""REQ-759: the auditor gives each of the owner's typed comments on a screen a verdict, met or not met, with a screenshot.

The rc walk re-checks every "not met" comment as its own catalog check before the rc goes to the owner.
Input JSON: [{"comment": "...", "screen": "...", "verdict": "met|not met", "screenshot": "path"}, ...]
Usage: python3 scripts/comment_verdicts.py VERDICTS.json   (prints the walk checks; exit 1 and the problems when a verdict is missing or invalid)
"""
import json
import sys

VERDICTS = ("met", "not met")


def problems(rows):
    out = []
    for i, r in enumerate(rows, 1):
        tag = f"comment {i} ({(r.get('comment') or '')[:40]})"
        if not (r.get("comment") or "").strip():
            out.append(f"{tag}: empty comment")
        if r.get("verdict") not in VERDICTS:
            out.append(f"{tag}: verdict must be one of {VERDICTS}, got {r.get('verdict')!r}")
        if not r.get("screenshot"):
            out.append(f"{tag}: no screenshot")
    return out


def walk_checks(rows):
    """One catalog check per 'not met' comment; raises when any verdict is missing, so no comment is skipped."""
    bad = problems(rows)
    if bad:
        raise ValueError("; ".join(bad))
    return [{"check": f"owner comment on {r.get('screen', '?')}: {r['comment']}", "screenshot": r["screenshot"]} for r in rows if r["verdict"] == "not met"]


def unwalked(rows, walk_text):
    try:
        checks = walk_checks(rows)
    except ValueError:
        return problems(rows)
    lines = [l.casefold() for l in walk_text.splitlines() if "walk" in l.casefold()]
    return [f"{c['check']}: not met and not re-checked in the walk" for c in checks if not any(c["check"].casefold() in l for l in lines)]


def main(argv):
    if len(argv) != 1:
        print(__doc__)
        return 2
    rows = json.load(open(argv[0], encoding="utf-8"))
    bad = problems(rows)
    if bad:
        print("\n".join(bad))
        return 1
    print(json.dumps(walk_checks(rows), indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
