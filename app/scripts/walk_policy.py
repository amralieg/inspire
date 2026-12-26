#!/usr/bin/env python3


VIEWPORTS = ("1440x900", "1280x800")


def walk_pass(results):
    return all(str(results.get(v, "")).upper() == "PASS" for v in VIEWPORTS)


def evidence_gaps(rec):
    gaps = [g for g, ok in (("asset hash not compared", rec.get("asset_hash_compared")), ("screenshots not viewed", rec.get("pngs_viewed"))) if not ok]
    for index, comment in enumerate(rec.get("amr_screen_comments", []), 1):
        verdict = str(comment.get("verdict", "")).lower()
        if verdict not in ("met", "not met"):
            gaps.append(f"screen comment {index} has no auditor verdict")
        if not comment.get("screenshot"):
            gaps.append(f"screen comment {index} has no screenshot")
        if verdict == "not met" and not comment.get("catalog_check"):
            gaps.append(f"screen comment {index} has no catalog check")
        if verdict == "not met" and not comment.get("rc_rechecked"):
            gaps.append(f"screen comment {index} was not rechecked")
    return gaps


def walk_state(rec):
    return "DONE" if walk_pass(rec.get("results", {})) and not evidence_gaps(rec) else "DEV"
