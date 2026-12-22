import argparse
import json
import subprocess
import sys

MIN_ACTIVE = 4


def shortfalls(active, profiles, minimum=MIN_ACTIVE):
    return ["%s: %d active CI runs, need %d" % (p, len(active.get(p, [])), minimum) for p in profiles if len(active.get(p, [])) < minimum]


def list_active(profile, run=subprocess.run):
    out = run(["databricks", "jobs", "list-runs", "--active-only", "-p", profile, "-o", "json"], capture_output=True, text=True, check=True).stdout
    data = json.loads(out or "[]")
    return data.get("runs", []) if isinstance(data, dict) else data


def main(argv=None, lister=list_active):
    ap = argparse.ArgumentParser()
    ap.add_argument("--profiles", required=True)
    ap.add_argument("--min", type=int, default=MIN_ACTIVE)
    args = ap.parse_args(argv)
    profiles = [p for p in args.profiles.split(",") if p]
    bad = shortfalls({p: lister(p) for p in profiles}, profiles, args.min)
    for line in bad:
        print(line)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
