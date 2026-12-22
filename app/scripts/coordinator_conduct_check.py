import argparse
import sys
from datetime import datetime, timedelta


def heartbeat_gaps(stamps, max_gap_minutes=15):
    times = sorted(datetime.fromisoformat(s.strip().replace('Z', '+00:00')) for s in stamps if s.strip())
    limit = timedelta(minutes=max_gap_minutes)
    return [(a.isoformat(), b.isoformat()) for a, b in zip(times, times[1:]) if b - a > limit]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--heartbeats')
    ap.add_argument('--max-gap-min', type=int, default=15)
    args = ap.parse_args(argv)
    bad = []
    if args.heartbeats:
        with open(args.heartbeats) as f:
            bad += [f'REQ-134 heartbeat gap {a} -> {b}' for a, b in heartbeat_gaps(f.read().splitlines(), args.max_gap_min)]
    for line in bad:
        print(line)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
