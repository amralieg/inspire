import sys


STEPS = ("RECEIVED", "HEARTBEAT cron", "STALLCHECK cron", "builders archived", "slots refilled", "watcher relaunched")


def missing_steps(done):
    return [f"{s}: not done" for s in STEPS if s not in set(done)]


if __name__ == "__main__":
    import json
    bad = missing_steps(json.load(open(sys.argv[1], encoding="utf-8")))
    print("\n".join(bad) or "OK")
    sys.exit(1 if bad else 0)
