import argparse, sys

SLOT_CAP = 3


def over_cap(live, cap=SLOT_CAP):
    return max(0, len(live) - cap)


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("slots_file")
    ap.add_argument("--cap", type=int, default=SLOT_CAP)
    args = ap.parse_args(argv)
    live = [ln.strip() for ln in open(args.slots_file) if ln.strip()]
    extra = over_cap(live, args.cap)
    if extra:
        print(f"slot cap {args.cap} exceeded by {extra}: {len(live)} live test slots")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
