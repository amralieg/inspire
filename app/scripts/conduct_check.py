import json, sys

OPUS_CAP_PER_H = 8.0


def opus_over_cap(opus_per_h, cap=OPUS_CAP_PER_H):
    return opus_per_h > cap


def cutoff_missed(posted_at, cutoff):
    return posted_at is None or posted_at > cutoff


def haiku_gap(lookup_batches, scout_batches):
    return [i for i, size in enumerate(lookup_batches) if size >= 3 and i not in scout_batches]


BURN_CAP_PER_H = 16.0


def pause_pick(burn_per_h, builders, cap=BURN_CAP_PER_H):
    if burn_per_h <= cap or not builders:
        return None
    return max(builders, key=builders.get)


def untriaged(failures, triage):
    return [f for f in failures if not (triage.get(f, {}).get("fix") or triage.get(f, {}).get("defect"))]


NOTES_MAX_AGE_MIN = 30


def notes_stale(last_beat_min, now_min, max_age=NOTES_MAX_AGE_MIN):
    return now_min - last_beat_min > max_age


def overrun_open(builders):
    return [b["id"] for b in builders if b["elapsed"] > b["budget"] and not b.get("closed")]


def replacement_without_reuse(pairs):
    return [new for new, old in pairs if not new.get("reuses_install") and old.get("installed")]


def misplaced(placements, load, allowed, limit=2.0):
    if not any(v >= limit for v in load.values()):
        return []
    return [b for b, w in placements.items() if w not in allowed]


def unmerged_done(done, merged):
    return [sha for sha in done if sha not in merged]


def unowned_rows(rows):
    return [r["id"] for r in rows if not r.get("owner")]


import re

RC_ETA_RE = re.compile(r"RC ETA: \S+ / features open \d+/463 / Critical \d+ / High \d+ / basis: .+")


def beat_missing_eta(text):
    return not any(RC_ETA_RE.fullmatch(line.strip()) for line in text.splitlines())



def stalled_unmessaged(builders, now_min, limit=20):
    return [b["id"] for b in builders if now_min - b["last_seen_min"] > limit and not b.get("stall_sent")]


def handover_gaps(h):
    return [k for k in ("go_ack", "counts_match", "old_crons_deleted") if not h.get(k)]


def stallcheck_overdue(last_check_min, now_min, cadence=30):
    return now_min - last_check_min > cadence


def idle_unclosed(builders, idle_limit=8):
    return [b["id"] for b in builders if b["idle_min"] > idle_limit and not b.get("closed")]


def false_active(builders, now_min, window=6):
    return [b["id"] for b in builders if b.get("claimed_active") and now_min - b["last_tool_min"] > window]


def refill_off_scope(rows):
    return [r["id"] for r in rows if not (r.get("feature") or r.get("severity") in ("Critical", "High"))]


def count_mismatch(reported, actual):
    return reported != actual


def post_gaps(post):
    return [k for k in ("live_n_of_14", "ls_remote", "features_done_of_463", "rc_eta") if not post.get(k)]


def post_before_refill(events):
    names = [e for e in events if e in ("refill", "post")]
    return bool(names) and names[0] != "refill"


def empty_slots(live, target=14):
    return max(0, target - live)


HANDOVER_ACTIONS = ("cron_recreated", "watchers_relaunched", "walks_closed", "refilled", "ci_resubmitted")


def handover_actions_missing(done):
    return [a for a in HANDOVER_ACTIONS if a not in done]


def checkpoint_gaps(post, posted_min, deadline_min):
    gaps = [k for k in ("features_done_of_463", "rc_eta") if not post.get(k)]
    return gaps + (["late"] if posted_min > deadline_min else [])



def green_unmerged(lanes):
    return [l["id"] for l in lanes if l.get("green") and not l.get("merged")]


def lanes_unresolved(lanes, now_min, deadline_min):
    return [l["id"] for l in lanes if now_min >= deadline_min and not l.get("merged") and not l.get("blocker")]


def queued_with_idle(reruns, idle_profiles):
    return [r["id"] for r in reruns if r.get("state") == "queued" and idle_profiles]


def deadline_misses(events, deadlines):
    return [k for k, due in deadlines.items() if events.get(k) is None or events[k] > due]


def idle_builder_gap(busy, target=6):
    return max(0, target - busy)


def overdue_rows(rows, now_min):
    return [r["id"] for r in rows if r["due_min"] < now_min and not r.get("done")]


def clean_unlanded(cis):
    return [c["id"] for c in cis if c["state"] == "clean" and not c.get("landed")]


def merge_unwalked(merges):
    return [m["id"] for m in merges if not (m.get("reinstalled") and m.get("rewalked"))]


def grants_not_in_asks(grants, asks_text):
    return [g for g in grants if g not in asks_text]


def walk_deadline_gap(run_ids, profiles, past_deadline):
    return past_deadline and not run_ids and len(set(profiles)) < 2


def waits_on_sp_table(plan):
    return plan.get("source") == "sp_owned_table" or not plan.get("discover_session_unvalued_row")



def main(argv=None):
    data = json.load(open((argv or sys.argv[1:])[0]))
    bad = []
    if opus_over_cap(data.get("opus_per_h", 0)):
        bad.append("opus spend over cap")
    if notes_stale(data.get("last_beat_min", 0), data.get("now_min", 0)):
        bad.append("notes beat stale")
    if untriaged(data.get("failures", []), data.get("triage", {})):
        bad.append("failure without fix or defect")
    if haiku_gap(data.get("lookup_batches", []), set(data.get("scout_batches", []))):
        bad.append("lookup batch not sent to scout")
    print("\n".join(bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
