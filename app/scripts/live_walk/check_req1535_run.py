"""REQ-1535 live fixture check: from the step ledger rows of two runs on the same fixture, deep value + full-text wall time drops by at least 50% and no call failed on throttling (429).
Usage: check_req1535_run.py --before before.json --after after.json (each: the rows of __inspire_step_ledger for one run, as a JSON list; started_at and ended_at as ISO text)."""
import argparse
import datetime
import json
import sys

STEPS = ("Valuing the Shortlisted Use Cases", "Writing the Full Text of Selected Use Cases")
MIN_DROP = 0.5


def _t(value):
    return datetime.datetime.fromisoformat(str(value).replace("Z", ""))


def wall_seconds(rows):
    picked = [r for r in rows if r.get("step") in STEPS or str(r.get("step", "")).startswith("FullText_")]
    if not picked:
        return None
    return (max(_t(r["ended_at"]) for r in picked) - min(_t(r["started_at"]) for r in picked)).total_seconds()


def evaluate(before, after):
    failures = []
    base, now = wall_seconds(before), wall_seconds(after)
    if base is None or now is None:
        failures.append("a run has no deep value or full-text step rows")
    elif base <= 0 or now > base * (1 - MIN_DROP):
        failures.append(f"deep value + full-text wall time {now:.0f}s vs {base:.0f}s: needs at least {int(MIN_DROP * 100)}% less")
    throttled = sum(int(r.get("rate_limit_errors") or 0) for r in after if r.get("step") in STEPS or str(r.get("step", "")).startswith("FullText_"))
    if throttled:
        failures.append(f"{throttled} calls failed on throttling (429) in the new run")
    return failures


def main(argv=None):
    parser = argparse.ArgumentParser()
    parser.add_argument("--before", required=True)
    parser.add_argument("--after", required=True)
    args = parser.parse_args(argv)
    failures = evaluate(json.load(open(args.before)), json.load(open(args.after)))
    print("PASS" if not failures else "FAIL " + " | ".join(failures))
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
