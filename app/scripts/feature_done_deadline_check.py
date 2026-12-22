import argparse
import datetime
import pathlib
import sys

from relay_rows_check import LEDGER, rows


def parse(value):
    return datetime.datetime.strptime(value, "%Y-%m-%dT%H:%MZ").replace(tzinfo=datetime.timezone.utc)


def main(argv):
    ap = argparse.ArgumentParser()
    ap.add_argument("ledger", nargs="?", default=str(LEDGER))
    ap.add_argument("--deadline", required=True)
    ap.add_argument("--min", type=int, default=1)
    ap.add_argument("--now")
    args = ap.parse_args(argv[1:])
    now = parse(args.now) if args.now else datetime.datetime.now(datetime.timezone.utc)
    if now < parse(args.deadline):
        return 0
    done = sum(1 for c in rows(pathlib.Path(args.ledger).read_text(encoding="utf-8")) if len(c) > 9 and c[3] == "DONE" and c[9].lower() == "feature")
    if done >= args.min:
        return 0
    print(f"feature rows DONE: {done} of {args.min} required by {args.deadline}")
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
