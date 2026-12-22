import json
import sys

LOOKUP_TOOLS = {"Read", "Grep", "Glob", "LS"}
BATCH_MIN = 3


def inline_batches(calls):
    found, run = [], 0
    for call in list(calls) + [{"tool": None}]:
        if call["tool"] in LOOKUP_TOOLS:
            run += 1
            continue
        if run >= BATCH_MIN:
            found.append(run)
        run = 0
    return found


if __name__ == "__main__":
    bad = inline_batches(json.load(open(sys.argv[1], encoding="utf-8")))
    print(f"{len(bad)} inline lookup batches of 3+ should go to scout" if bad else "OK")
    sys.exit(1 if bad else 0)
