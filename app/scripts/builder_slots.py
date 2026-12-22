#!/usr/bin/env python3
import sys

TARGET = 6


def slots_to_fill(live, queued, target=TARGET):
    return max(0, min(target - live, queued))


def main(argv):
    if len(argv) != 2:
        print("usage: builder_slots.py LIVE QUEUED")
        return 2
    n = slots_to_fill(int(argv[0]), int(argv[1]))
    print("START %d" % n)
    return 0 if n == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
