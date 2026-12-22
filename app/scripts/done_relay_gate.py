#!/usr/bin/env python3
"""REQ-1317: a relayed DONE report carries a recorded ledger row and a closed session.

  done_relay_gate.py --report REPORT.txt --recorded RECORDED.txt

RECORDED.txt lists the session ids whose ledger row is recorded and whose session is closed, one per line. Each `<session> DONE` in the
report whose session is not listed is printed as `VIOLATION <session>`; exit 1. Otherwise exit 0.
"""
import argparse
import re
import sys


def unrecorded(report, recorded):
    return [s for s in dict.fromkeys(re.findall(r"(\w+) DONE\b", report)) if s not in recorded]


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    ap.add_argument("--recorded", required=True)
    a = ap.parse_args(argv)
    found = unrecorded(open(a.report).read(), open(a.recorded).read().split())
    for s in found:
        print("VIOLATION %s DONE is relayed with no recorded ledger row or closed session" % s)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
