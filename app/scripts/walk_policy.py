#!/usr/bin/env python3


VIEWPORTS = ("1440x900", "1280x800")


def walk_pass(results):
    return all(str(results.get(v, "")).upper() == "PASS" for v in VIEWPORTS)


def evidence_gaps(rec):
    return [g for g, ok in (("asset hash not compared", rec.get("asset_hash_compared")), ("screenshots not viewed", rec.get("pngs_viewed"))) if not ok]


def walk_state(rec):
    return "DONE" if walk_pass(rec.get("results", {})) and not evidence_gaps(rec) else "DEV"


def chips_answered(chips):
    return f"{sum(1 for c in chips if c.get('answer'))}/{len(chips)} chips answered"


def merge_target(apps, install_id):
    return [a["name"] for a in apps if a.get("created_by_install") == install_id]


def foreign_page_tables(tables, principal):
    return [t["name"] for t in tables if t.get("owner") not in (None, principal)]
