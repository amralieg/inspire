#!/usr/bin/env python3
import argparse
import sys


def names(text):
    return [n for n in (text or "").replace(",", " ").split() if n]


def violations(installed, scratch):
    found = []
    if len(set(scratch)) != 2:
        found.append(f"{len(set(scratch))} scratch Apps declared; the test build uses exactly 2")
    for name in sorted(set(installed) - set(scratch)):
        found.append(f"install on {name}, which is not one of the scratch Apps {sorted(set(scratch))}")
    return found


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--installed", default="")
    ap.add_argument("--scratch", default="")
    a = ap.parse_args(argv)
    installed = names(a.installed)
    if not installed:
        return 0
    found = violations(installed, names(a.scratch))
    for line in found:
        print(f"SCRATCH INSTALL (D-TEST14): {line}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
