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


def stale_scratch(apps, now, busy_text="", scratch=SCRATCH, hours=FRESH_HOURS):
    """Returns (delete, keep) as lists of (name, reason-or-empty)."""
    delete, keep = [], []
    for app in apps:
        name = app.get("name", "")
        updated = _when(app.get("update_time") or app.get("create_time"))
        if PROTECTED.match(name):
            keep.append((name, "release, demo or shared App"))
        elif not scratch.match(name):
            keep.append((name, "not a scratch name"))
        elif updated is None or now - updated < datetime.timedelta(hours=hours):
            keep.append((name, f"updated in the last {hours} h or no update time"))
        elif name in busy_text:
            keep.append((name, "named by a running job"))
        else:
            delete.append((name, ""))
    return delete, keep


# REQ-1479: a walk or install on a workspace at its App limit deletes the stale walk Apps it owns first, then falls back to another profile.
WALK_SCRATCH = re.compile(r"^inspire-walk-")
WALK_STALE_HOURS = 6
LIMIT_TEXT = "maximum limit of"


def _apps_of(api):
    apps = api("GET", "/api/2.0/apps")
    return apps.get("apps", []) if isinstance(apps, dict) else apps


def make_room(api, now=None, log=print, scratch=WALK_SCRATCH, hours=WALK_STALE_HOURS):
    """Delete the inspire-walk-* Apps older than `hours` that no running job names. Returns the deleted names."""
    runs = api("GET", "/api/2.1/jobs/runs/list?active_only=true")
    delete, _ = stale_scratch(_apps_of(api), now or datetime.datetime.now(datetime.timezone.utc), json.dumps(runs), scratch, hours)
    for name, _ in delete:
        log(f"  deleted stale walk App {name}")
        api("DELETE", f"/api/2.0/apps/{name}")
    return [name for name, _ in delete]


def create_app_with_room(apis, profiles, name, now=None, log=print):
    """Create App `name` on the first profile that has room: at the limit, clear the stale walk Apps and retry once, else try the next
    profile. Any other error is raised. `apis` maps a profile to its api callable. Returns the profile used."""
    last = None
    for profile in profiles:
        api = apis[profile]
        for attempt in (1, 2):
            try:
                api("POST", "/api/2.0/apps", {"name": name})
                return profile
            except RuntimeError as exc:
                if LIMIT_TEXT not in str(exc):
                    raise
                last = exc
                if attempt == 1 and not make_room(api, now, log):
                    break
        log(f"  {profile} is at its App limit; trying the next profile")
    raise last or RuntimeError(f"no profile given to create {name}")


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
