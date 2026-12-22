import argparse
import sys
from datetime import datetime, timedelta


def stamp(text):
    return datetime.fromisoformat(text.strip().replace("Z", "+00:00"))


def violations(stamps, max_gap_min, now=None):
    times = sorted(stamp(s) for s in stamps if s.strip())
    if now:
        times.append(stamp(now))
    limit = timedelta(minutes=max_gap_min)
    return [f"no sweep between {a.isoformat()} and {b.isoformat()}" for a, b in zip(times, times[1:]) if b - a > limit]


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument("--log", required=True)
    p.add_argument("--max-gap-min", type=float, default=15)
    p.add_argument("--now")
    a = p.parse_args(argv)
    found = violations(open(a.log).read().splitlines(), a.max_gap_min, a.now)
    for f in found:
        print(f)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
