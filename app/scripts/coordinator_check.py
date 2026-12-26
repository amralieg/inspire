import re

MIN_CLOSES = 3


def closes_by_deadline(records, deadline):
    ok = [r for r in records if len(r) >= 4 and re.fullmatch(r"REQ-[\w-]+", r[0]) and re.fullmatch(r"[0-9a-f]{7,40}", r[1]) and r[2] <= deadline]
    return [("closes", f"closed_by_{deadline}={len(ok)}_under_{MIN_CLOSES}")] if len(ok) < MIN_CLOSES else []


def deadline_check(records):
    return closes_by_deadline(records, "02:30")
