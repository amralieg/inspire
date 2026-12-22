import os
import re
import sys

from ledger_conduct_check import parse_ledger

GREEN_SIGNALS = {"new=0", "ci=pass"}


def read_records(path):
    with open(path, encoding="utf-8") as f:
        return [line.rstrip("\n").split("\t") for line in f if line.strip()]


def green_unmerged(records):
    return [(r[0], "green_not_merged") for r in records if len(r) >= 2 and r[1] in GREEN_SIGNALS and (len(r) < 3 or not r[2])]


WALK_CAP = 6


def walk_cap(records):
    live = [r for r in records if len(r) >= 2 and r[1] == "live"]
    return [("walks", f"live_walks={len(live)}_over_{WALK_CAP}")] if len(live) > WALK_CAP else []


MIN_CLOSES = 3


def closes_by_deadline(records, deadline):
    ok = [r for r in records if len(r) >= 4 and re.fullmatch(r"REQ-[\w-]+", r[0]) and re.fullmatch(r"[0-9a-f]{7,40}", r[1]) and r[2] <= deadline]
    return [("closes", f"closed_by_{deadline}={len(ok)}_under_{MIN_CLOSES}")] if len(ok) < MIN_CLOSES else []


def deadline_check(records):
    return closes_by_deadline(records, "02:30")


def approval_unrecorded(rows, approval_id, sha):
    got = [r for r in rows if r["id"] == approval_id and r["state"] not in ("OPEN", "BUILDING") and sha in " ".join(r.values())]
    return [] if got else [(approval_id, "approval_not_recorded")]


def minutes(stamp):
    hour, minute = stamp.split(":")[:2]
    return int(hour) * 60 + int(minute)


def beat_on_time(records, due, grace=5):
    ok = [r for r in records if len(r) >= 2 and r[0] == "beat" and 0 <= minutes(r[1]) - minutes(due) <= grace]
    return [] if ok else [("beat", f"no_beat_at_{due}")]


def builders_halted(records):
    return [(r[0], "builder_paused_or_stopped") for r in records if len(r) >= 2 and r[0] != "beat" and r[1] in ("paused", "stopped")]


def beat_1840(records):
    return beat_on_time(records, "18:40") + builders_halted(records)


def merge_1930(records):
    ok = [r for r in records if len(r) >= 3 and r[0] == "merge" and re.fullmatch(r"[0-9a-f]{40}", r[1]) and minutes(r[2]) <= minutes("19:30")]
    return [] if ok else [("merge", "no_clean_merge_with_ls_remote_sha_by_19:30")]


def feature_1930(records):
    ok = [r for r in records if len(r) >= 4 and r[0] == "feature" and re.fullmatch(r"REQ-[\w-]+", r[1]) and r[2] == "DONE" and minutes(r[3]) <= minutes("19:30")]
    return [] if ok else [("feature", "no_feature_done_by_19:30")]


def red_decision(records):
    out = []
    for r in records:
        if len(r) < 3:
            continue
        if r[1] == "yes" and r[2] != "merged:REQ-1011":
            out.append((r[0], "dev_red_not_merged_under_REQ-1011"))
        elif r[1] == "no" and not (r[2].startswith("quote:") and r[2][6:].strip()):
            out.append((r[0], "failure_not_quoted"))
    return out


def failed_runs_classified(records):
    out = []
    for r in records:
        if len(r) < 3 or r[1] != "FAILED":
            continue
        if r[2] not in ("test", "infra"):
            out.append((r[0], "failure_not_classified"))
        elif r[2] == "infra" and not (len(r) > 3 and r[3] == "moved"):
            out.append((r[0], "infra_failure_compares_not_moved"))
    return out


BOTH = ("1440x900", "1280x800")


def walk_gaps(records, required):
    passed = {(r[0], r[1]) for r in records if len(r) >= 3 and r[2] == "PASS"}
    return [(item, f"not_walked_{view}") for item, views in required for view in views if (item, view) not in passed]


def walk_REQ1130(records):
    return walk_gaps(records, [(item, BOTH) for item in ("REQ-024", "REQ-065", "REQ-048")])


def walk_REQ1134(records):
    return walk_gaps(records, [("REQ-038", BOTH), ("wizard_rows", BOTH)])


def walk_REQ1152(records):
    return walk_gaps(records, [("unreadable_tables_named", ("any",)), ("walk593a", BOTH)])


def walk_REQ1153(records):
    return walk_gaps(records, [("build_wizard", BOTH), ("mvp_built", ("any",))])


def walk_REQ1155(records):
    return walk_gaps(records, [(f"REQ-{n}", BOTH) for n in ("008", "057", "058", "064", "069")])


def walk_REQ1183(records):
    return walk_gaps(records, [("defaults_endpoint", ("any",)), ("asset_hash", ("any",))] + [(item, ("1440x900",)) for item in ("review", "build", "build_next", "drawer")])


TTFUC_LIMIT = 345


def walk_REQ1139(records):
    hits = walk_gaps(records, [("R01", BOTH), ("launch_walk", ("any",))])
    ttfuc = [r for r in records if len(r) >= 3 and r[0] == "ttfuc_seconds" and r[1] == "job_log" and r[2].isdigit()]
    if not ttfuc:
        return hits + [("ttfuc_seconds", "ttfuc_not_read_from_job_log")]
    return hits + ([("ttfuc_seconds", f"ttfuc_{ttfuc[0][2]}_over_{TTFUC_LIMIT}")] if int(ttfuc[0][2]) > TTFUC_LIMIT else [])


def sweep_gaps(records, due, grace=5):
    hits = [] if any(len(r) >= 2 and r[0] == "sweep" and 0 <= minutes(r[1]) - minutes(due) <= grace for r in records) else [("sweep", f"no_sweep_at_{due}")]
    for r in records:
        if len(r) < 2 or r[0] == "sweep":
            continue
        if r[1] in ("paused", "stopped"):
            hits.append((r[0], "builder_paused_or_stopped"))
        elif r[1] in ("DONE", "BLOCKED", "stalled") and not (len(r) > 2 and r[2]):
            hits.append((r[0], f"{r[1]}_without_action"))
    return hits


def selfwake_REQ1004(records):
    return sweep_gaps(records, "15:59")


def selfwake_REQ1008(records):
    return sweep_gaps(records, "16:09")


def selfwake_REQ1009(records):
    return sweep_gaps(records, "16:19")


def selfwake_REQ1010(records):
    return sweep_gaps(records, "16:29")


def selfwake_REQ1015(records):
    return sweep_gaps(records, "16:39")


def selfwake_REQ1022(records):
    return sweep_gaps(records, "17:03")


def selfwake_REQ1023(records):
    return sweep_gaps(records, "17:09")


def selfwake_REQ1024(records):
    return sweep_gaps(records, "17:19")


def walk_evidence_pushed(records):
    hits = []
    for r in records:
        if len(r) < 4:
            continue
        if not re.fullmatch(r"[0-9a-f]{7,40}", r[2]):
            hits.append((r[0], "row_evidence_not_pushed"))
        if r[1] == "PASS" and r[3] != "DONE":
            hits.append((r[0], "pass_row_feature_not_done"))
    return hits


MAX_BUILDERS = 6
BURN_CEILING = 16


def builder_cap(records):
    hits = []
    live = [r for r in records if len(r) >= 2 and r[0] == "builder"]
    if len(live) > MAX_BUILDERS:
        hits.append(("builders", f"builders_{len(live)}_over_{MAX_BUILDERS}"))
    for r in records:
        if len(r) >= 2 and r[0] == "burn" and float(r[1]) > BURN_CEILING:
            hits.append(("burn", f"burn_{r[1]}_over_{BURN_CEILING}_per_hour"))
    return hits


def walk800c_report(records):
    for r in records:
        if len(r) >= 3 and r[0] == "walk800c" and minutes(r[2]) <= minutes("17:45"):
            if r[1] == "DONE":
                return []
            if r[1] == "BLOCKED":
                has = len(r) >= 6 and r[3].isdigit() and int(r[3]) > 0 and r[4] and re.fullmatch(r"\d\d:\d\d", r[5])
                return [] if has else [("walk800c", "blocked_without_rows_left_cause_or_new_due")]
    return [("walk800c", "no_done_or_blocked_report_by_17:45")]


def idle_slots_filled(records):
    filled = [r for r in records if len(r) >= 3 and r[0] == "slot" and r[1] == "w11" and r[2]]
    hits = [] if len(filled) >= 2 else [("w11", f"slots_filled_{len(filled)}_under_2")]
    return hits + [(r[0], "builder_paused_or_stopped") for r in records if len(r) >= 2 and r[0] != "slot" and r[1] in ("paused", "stopped")]


CHECKS = {"green_unmerged": green_unmerged, "walk_cap": walk_cap, "closes_by_deadline": deadline_check, "beat_1840": beat_1840, "merge_1930": merge_1930, "feature_1930": feature_1930, "red_decision": red_decision, "failed_runs_classified": failed_runs_classified, "walk_REQ1130": walk_REQ1130, "walk_REQ1134": walk_REQ1134, "walk_REQ1152": walk_REQ1152, "walk_REQ1153": walk_REQ1153, "walk_REQ1155": walk_REQ1155, "walk_REQ1183": walk_REQ1183, "walk_REQ1139": walk_REQ1139, "selfwake_REQ1004": selfwake_REQ1004, "selfwake_REQ1008": selfwake_REQ1008, "selfwake_REQ1009": selfwake_REQ1009, "selfwake_REQ1010": selfwake_REQ1010, "selfwake_REQ1015": selfwake_REQ1015, "selfwake_REQ1022": selfwake_REQ1022, "selfwake_REQ1023": selfwake_REQ1023, "selfwake_REQ1024": selfwake_REQ1024, "walk_evidence_pushed": walk_evidence_pushed, "builder_cap": builder_cap, "walk800c_report": walk800c_report, "idle_slots_filled": idle_slots_filled}


def main(argv):
    if argv[1] == "approval":
        with open(argv[2], encoding="utf-8") as f:
            hits = approval_unrecorded(parse_ledger(f.read()), argv[3], argv[4])
        for key, kind in hits:
            print(f"{key}\t{kind}")
        return 1 if hits else 0
    if argv[1] == "dir":
        hits = [(f"{name}:{key}", kind) for name, check in CHECKS.items() if os.path.exists(os.path.join(argv[2], name + ".tsv")) for key, kind in check(read_records(os.path.join(argv[2], name + ".tsv")))]
    else:
        hits = CHECKS[argv[1]](read_records(argv[2]))
    for key, kind in hits:
        print(f"{key}\t{kind}")
    return 1 if hits else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
