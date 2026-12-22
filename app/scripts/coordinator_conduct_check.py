import argparse
import json
import re
import sys
from datetime import datetime, timedelta


def heartbeat_gaps(stamps, max_gap_minutes=15):
    times = sorted(datetime.fromisoformat(s.strip().replace('Z', '+00:00')) for s in stamps if s.strip())
    limit = timedelta(minutes=max_gap_minutes)
    return [(a.isoformat(), b.isoformat()) for a, b in zip(times, times[1:]) if b - a > limit]


CLOSED_STATES = {'DONE', 'OUT', 'SUPERSEDED'}


def rc_cut_blockers(ledger_text, scope='RC2'):
    rows = []
    for line in ledger_text.splitlines():
        cells = [c.strip() for c in line.split('|')]
        if len(cells) > 8 and re.fullmatch(r'REQ-[\w-]+', cells[1]) and cells[4] not in CLOSED_STATES and scope in cells[8:]:
            rows.append(cells[1])
    return rows


ACTIONABLE = {'DONE', 'BLOCKED', 'STALLED'}


def selfwake_violations(beats):
    out = []
    for beat in beats:
        if beat.get('paused'):
            out.append(f"{beat.get('at')} the sweep paused")
        for b in beat.get('builders', []):
            if str(b.get('state', '')).upper() in ACTIONABLE and not b.get('acted'):
                out.append(f"{beat.get('at')} builder {b.get('id')} is {b.get('state')} and was not acted on")
    return out


def load_beats(path):
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--heartbeats')
    ap.add_argument('--max-gap-min', type=int, default=15)
    ap.add_argument('--ledger')
    ap.add_argument('--beats')
    ap.add_argument('--scope', default='RC2')
    args = ap.parse_args(argv)
    bad = []
    if args.heartbeats:
        with open(args.heartbeats) as f:
            bad += [f'REQ-134 heartbeat gap {a} -> {b}' for a, b in heartbeat_gaps(f.read().splitlines(), args.max_gap_min)]
    if args.ledger:
        with open(args.ledger) as f:
            bad += [f'REQ-151 {r} is in scope {args.scope} and not closed at the RC cut' for r in rc_cut_blockers(f.read(), args.scope)]
    if args.beats:
        bad += [f'SELFWAKE {v}' for v in selfwake_violations(load_beats(args.beats))]
    for line in bad:
        print(line)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
