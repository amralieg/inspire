#!/usr/bin/env python3
import json
import sys


DECISIONS_PER_STEP = 1


def jammed(steps):
    return [s["id"] for s in steps if len(s.get("decisions") or []) > DECISIONS_PER_STEP]


def split_results(steps):
    ids = {s["id"] for s in steps}
    return sorted(ids & {"data", "results"}) if {"data", "results"} <= ids else []


def last_step_problems(steps):
    if not steps:
        return ["no steps"]
    last = steps[-1]
    out = []
    if not last.get("shows_choices"):
        out.append("last step does not show the chosen options")
    if not last.get("scrollable"):
        out.append("last step choices are not scrollable")
    return out


def main(argv):
    steps = json.load(open(argv[1]) if len(argv) > 1 else sys.stdin)
    problems = [f"jammed: {j}" for j in jammed(steps)] + [f"split: {s}" for s in split_results(steps)] + last_step_problems(steps)
    print("\n".join(problems) or "ok")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
