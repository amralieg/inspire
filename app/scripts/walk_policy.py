#!/usr/bin/env python3
import json
import sys

VIEWPORTS = ("1440x900", "1280x800")


def walk_pass(results):
    return all(str(results.get(v, "")).upper() == "PASS" for v in VIEWPORTS)


def evidence_gaps(rec):
    return [g for g, ok in (("asset hash not compared", rec.get("asset_hash_compared")), ("screenshots not viewed", rec.get("pngs_viewed"))) if not ok]


def walk_state(rec):
    return "DONE" if walk_pass(rec.get("results", {})) and not evidence_gaps(rec) else "DEV"


class InFlight:
    def __init__(self):
        self.keys = set()

    def begin(self, key):
        if key in self.keys:
            return 409
        self.keys.add(key)
        return 200

    def end(self, key):
        self.keys.discard(key)


def clean_walk(w):
    return walk_pass(w.get("results", {})) and w.get("console_errors", 1) == 0 and w.get("http_errors", 1) == 0


def chips_answered(chips):
    return f"{sum(1 for c in chips if c.get('answer'))}/{len(chips)} chips answered"


def main(argv=None):
    args = argv if argv is not None else sys.argv[1:]
    walks = json.load(open(args[0])) if args else json.load(sys.stdin)
    gate = InFlight()
    bad = 0
    for w in walks:
        code = gate.begin(w["key"])
        state = walk_state(w) if code == 200 else "DUPLICATE"
        ok = code == 200 and clean_walk(w)
        bad += not ok
        print(f"{w['key']} {code} {state} {'clean' if ok else 'not clean'}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
