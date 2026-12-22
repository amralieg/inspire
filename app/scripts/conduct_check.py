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
