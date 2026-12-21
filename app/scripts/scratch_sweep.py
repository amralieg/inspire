#!/usr/bin/env python3
"""REQ-1560: list, and with --apply delete, the stale scratch Apps on one profile.
  python3 scratch_sweep.py --profile P            # lists what would be deleted
  python3 scratch_sweep.py --profile P --apply    # deletes it
Kept always: inspire-ai*, rc2g*, upg*, showcase*, semunity-*, shared walk Apps, any App updated in the last 3 h, any App named by a running job run.
Scratch means an `inspire-` name (or a numbered copy of one: name-2, name-v2) that is not kept."""
import argparse, datetime, json, os, re, subprocess, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "live_walk"))
from walk_teardown import PROTECTED, api_for  # noqa: E402

SCRATCH = re.compile(r"^inspire-")
FRESH_HOURS = 3


def _when(text):
    try:
        return datetime.datetime.fromisoformat(str(text).replace("Z", "+00:00"))
    except ValueError:
        return None


def stale_scratch(apps, now, busy_text=""):
    """Returns (delete, keep) as lists of (name, reason-or-empty)."""
    delete, keep = [], []
    for app in apps:
        name = app.get("name", "")
        updated = _when(app.get("update_time") or app.get("create_time"))
        if PROTECTED.match(name):
            keep.append((name, "release, demo or shared App"))
        elif not SCRATCH.match(name):
            keep.append((name, "not a scratch name"))
        elif updated is None or now - updated < datetime.timedelta(hours=FRESH_HOURS):
            keep.append((name, f"updated in the last {FRESH_HOURS} h or no update time"))
        elif name in busy_text:
            keep.append((name, "named by a running job"))
        else:
            delete.append((name, ""))
    return delete, keep


def main(argv=None, api=None, now=None, log=print):
    ap = argparse.ArgumentParser()
    ap.add_argument("--profile", required=True)
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args(argv)
    api = api or api_for(args.profile)
    apps = api("GET", "/api/2.0/apps")
    apps = apps.get("apps", []) if isinstance(apps, dict) else apps
    runs = api("GET", "/api/2.1/jobs/runs/list?active_only=true")
    delete, keep = stale_scratch(apps, now or datetime.datetime.now(datetime.timezone.utc), json.dumps(runs))
    for name, why in keep:
        log(f"  keep   {name}: {why}")
    for name, _ in delete:
        log(f"  {'delete' if args.apply else 'would delete'} {name}")
        if args.apply:
            api("DELETE", f"/api/2.0/apps/{name}")
    log(f"{len(delete)} stale scratch App(s) {'deleted' if args.apply else 'listed'}; {len(keep)} kept")
    return 0


if __name__ == "__main__":
    sys.exit(main())
