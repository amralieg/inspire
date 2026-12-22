#!/usr/bin/env python3
import sys


def read_ids(path):
    with open(path, encoding="utf-8") as handle:
        return {line.strip() for line in handle if line.strip() and not line.startswith("#")}


def new_failures(failing, baseline):
    return sorted(set(failing) - set(baseline))


def main(argv):
    if len(argv) != 2:
        print("usage: ci_new_failures.py FAILING_IDS_FILE BASELINE_IDS_FILE")
        return 2
    new = new_failures(read_ids(argv[0]), read_ids(argv[1]))
    print(f"new={len(new)}")
    print("\n".join(new))
    return 1 if new else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
