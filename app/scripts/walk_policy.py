#!/usr/bin/env python3
import re


VIEWPORTS = ("1440x900", "1280x800")


def walk_pass(results):
    return all(str(results.get(v, "")).upper() == "PASS" for v in VIEWPORTS)


def evidence_gaps(rec):
    return [g for g, ok in (("asset hash not compared", rec.get("asset_hash_compared")), ("screenshots not viewed", rec.get("pngs_viewed"))) if not ok]


def walk_state(rec):
    return "DONE" if walk_pass(rec.get("results", {})) and not evidence_gaps(rec) else "DEV"


def chips_answered(chips):
    return f"{sum(1 for c in chips if c.get('answer'))}/{len(chips)} chips answered"


def fixture_fault(missing_privileges):
    return f"fixture: signed-in user lacks {', '.join(missing_privileges)}" if missing_privileges else None


def missing_privileges(text):
    seen = []
    for m in re.finditer(r"does not have ([A-Z][A-Z_ ]*[A-Z]) on\b", text):
        if m.group(1) not in seen:
            seen.append(m.group(1))
    return seen


def red_reason(script, rc, lines):
    base = f"walk {script} red rc={rc}"
    fault = fixture_fault(missing_privileges("".join(lines)))
    return f"{base}; {fault}" if fault else base
