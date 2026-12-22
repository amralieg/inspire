#!/usr/bin/env python3
import argparse
import importlib
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
GATES = ("blocker_relay_gate", "open_decision_relay_gate", "unproven_walk_relay_gate", "relay_batch_gate", "walk_followup_gate")


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    report = open(ap.parse_args(argv).report).read()
    bad = 0
    for name in GATES:
        for n, why in importlib.import_module(name).violations(report):
            print("VIOLATION %s line %s %s" % (name, n, why))
            bad = 1
    return bad


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
