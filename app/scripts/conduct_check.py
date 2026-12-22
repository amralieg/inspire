import argparse
import json
import sys

BEAT_CHECKS = []


def beat_check(fn):
    BEAT_CHECKS.append(fn)
    return fn


@beat_check
def null_counts(beat):
    return [f"count {k} is null" for k, v in (beat.get("counts") or {}).items() if v is None]


@beat_check
def beat_content(beat):
    problems = []
    if not beat.get("sessions"):
        problems.append("beat lists no sessions")
    if not beat.get("eta"):
        problems.append("beat has no ETA")
    elif not beat.get("eta_cause"):
        problems.append("ETA has no cause")
    return problems


@beat_check
def done_reports(beat):
    return [f"DONE report {r.get('sha') or '?'} has no {k}" for r in beat.get("done_reports") or [] for k in ("sha", "merged", "walk") if not r.get(k)]


@beat_check
def merge_gate(beat):
    m = beat.get("merge")
    if not m:
        return []
    if m.get("new_failures", 0) > 0 and m.get("merged"):
        return ["merged with new failures"]
    if m.get("new_failures", 0) > 0 and not m.get("failures_sent"):
        return ["new failures were not sent to the governor"]
    return []


IDLE_LIMIT_MIN = 30


@beat_check
def fleet_rules(beat):
    problems = []
    live = 0
    for s in beat.get("sessions") or []:
        if not isinstance(s, dict):
            continue
        if s.get("state") == "idle" and not s.get("rolled_over") and s.get("idle_min", 0) > IDLE_LIMIT_MIN and not s.get("closed"):
            problems.append(f"session {s.get('id')} idle {s['idle_min']} min and not closed")
        if s.get("role") == "builder" and s.get("state") == "live":
            live += 1
    target = beat.get("builders_target")
    if target is not None and live < target:
        problems.append(f"{live} live builders, target {target}")
    for plan in beat.get("fix_plans_due") or []:
        if not plan.get("posted"):
            problems.append(f"fix plan for {plan.get('for')} not posted")
    return problems


@beat_check
def finished_runs(beat):
    problems = []
    for r in beat.get("runs") or []:
        if r.get("state") not in ("SUCCESS", "FAILED", "CANCELLED"):
            continue
        for k, msg in (("closed", "is not closed"), ("archived", "is not archived"), ("result_recorded", "has no result recorded")):
            if not r.get(k):
                problems.append(f"finished run {r.get('id')} {msg}")
    return problems


@beat_check
def predecessor_kept(beat):
    return [f"rolled-over predecessor {s.get('id')} was closed" for s in beat.get("sessions") or [] if isinstance(s, dict) and s.get("rolled_over") and s.get("closed")]


def beat_problems(beat):
    return [p for fn in BEAT_CHECKS for p in fn(beat)]


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("beats")
    args = parser.parse_args(argv)
    bad = 0
    with open(args.beats, encoding="utf-8") as handle:
        for number, line in enumerate(handle, 1):
            if not line.strip():
                continue
            for problem in beat_problems(json.loads(line)):
                bad += 1
                print(f"{args.beats}:{number}: {problem}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
