"""C93-CLEANUP-COLLISION: the one cleanup path for walk and builder assets (Apps, jobs, schemas, Genie spaces, dashboards, alerts).
A cleanup deletes only an exact name the caller recorded itself (a ledger file it appended to when it created the asset).
A name that is not in the ledger, a name with a wildcard, and any shared walk App (inspire-live-walk-sales*) is refused with a logged reason.
A dry-run list is printed before any delete. Never select assets by prefix, glob or list-and-filter.

  python3 owned_cleanup.py --ledger L --record NAME                 # after creating NAME
  python3 owned_cleanup.py --ledger L --kind app --profile P NAME   # dry run: prints the plan only
  python3 owned_cleanup.py --ledger L --kind app --profile P NAME --execute
"""
import argparse, contextlib, os, re, subprocess, sys

PROTECTED = re.compile(r"^(inspire-live-walk-sales|inspire-c98-mvp-)")
WILDCARD = re.compile(r"[*?\[\]{}\s]")
DELETE_COMMANDS = {"app": ["apps", "delete"], "job": ["jobs", "delete"], "schema": ["schemas", "delete"],
                   "genie": ["genie", "trash-space"], "dashboard": ["lakeview", "trash"], "alert": ["alerts", "delete"]}
# job, genie, dashboard and alert take the id the creator recorded; app and schema take the exact name (schema: catalog.schema).


def record(ledger, name):
    with open(ledger, "a", encoding="utf-8") as handle:
        handle.write(name.strip() + "\n")


def owned_names(ledger):
    if not os.path.exists(ledger):
        return set()
    with open(ledger, encoding="utf-8") as handle:
        return {line.strip() for line in handle if line.strip()}


def refusal(name, owned):
    if not name or WILDCARD.search(name):
        return "not an exact name (empty, wildcard or whitespace)"
    if PROTECTED.match(name):
        return "a shared live-walk App that other sessions use"
    if name not in owned:
        return "not recorded by this caller (another session's asset)"
    return ""


def plan(requested, owned):
    keep, refused = [], []
    for name in dict.fromkeys(requested):
        why = refusal(name, owned)
        (refused.append((name, why)) if why else keep.append(name))
    return keep, refused


def run(requested, owned, delete, execute=False, log=print):
    """Prints the dry-run list first; calls delete(name) only for the allowed names and only when execute is true."""
    keep, refused = plan(requested, owned)
    for name in keep:
        log(f"  would delete {name}")
    for name, why in refused:
        log(f"  REFUSED {name}: {why}")
    if execute:
        for name in keep:
            delete(name)
            log(f"  deleted {name}")
    return keep, refused


@contextlib.contextmanager
def created_app_guard(name, exists, delete, ledger, keep_on_success=True, log=print):
    """REQ-1479: a walk or install deletes only an App it created itself, in a finally path, even when it fails.
    exists(name) is read before the body runs: an App that already exists is never recorded, so it is never deleted.
    keep_on_success keeps a created App when the body succeeds (an install that a later walk uses); a failure always cleans up."""
    existed = bool(exists(name))
    failed = True
    try:
        yield not existed
        failed = False
    finally:
        if not existed and exists(name) and (failed or not keep_on_success):
            record(ledger, name)
            run([name], owned_names(ledger), delete, True, log)


def record_asset(ledger, kind, ident):
    """REQ-1534: tag an asset the moment it is created: one `kind:id` line (kind is a DELETE_COMMANDS key; id is the recorded id or exact name)."""
    record(ledger, f"{kind}:{ident}")


def teardown(ledger, deleters, log=print):
    """Deletes every `kind:id` the ledger holds, once each, never stopping at one failure. deleters maps kind -> delete(id).
    A shared walk App, an unknown kind and a wildcard id are refused. Returns the (kind, id) pairs that could not be deleted."""
    failed = []
    for entry in dict.fromkeys(sorted(owned_names(ledger))):
        kind, _, ident = entry.partition(":")
        if kind not in deleters or not ident or WILDCARD.search(ident) or (kind == "app" and PROTECTED.match(ident)):
            log(f"  REFUSED {entry}: unknown kind, empty or wildcard id, or a shared App")
            continue
        try:
            deleters[kind](ident)
            log(f"  deleted {kind} {ident}")
        except Exception as e:  # one refused delete must not leave the other assets behind
            failed.append((kind, ident))
            log(f"  FAILED {kind} {ident}: {str(e).splitlines()[0][:200] if str(e) else type(e).__name__}")
    return failed


@contextlib.contextmanager
def teardown_guard(ledger, deleters, log=print):
    """REQ-1534: whatever the body recorded in the ledger is deleted when it ends: pass, fail or kill (finally; SIGTERM raises SystemExit)."""
    try:
        yield
    finally:
        teardown(ledger, deleters, log)


def cli_deleters(profile):
    """Deleters that call the databricks CLI with the recorded id or name."""
    def make(kind):
        return lambda ident: subprocess.run(["databricks", *DELETE_COMMANDS[kind], ident, "--profile", profile], check=True)
    return {kind: make(kind) for kind in DELETE_COMMANDS}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--ledger", required=True)
    ap.add_argument("--record", metavar="NAME")
    ap.add_argument("--kind", choices=sorted(DELETE_COMMANDS))
    ap.add_argument("--profile")
    ap.add_argument("--execute", action="store_true")
    ap.add_argument("--teardown", action="store_true", help="delete every kind:id the ledger holds (REQ-1534)")
    ap.add_argument("names", nargs="*")
    args = ap.parse_args(argv)
    if args.record:
        record(args.ledger, args.record)
        return 0
    if args.teardown:
        return 1 if teardown(args.ledger, cli_deleters(args.profile)) else 0
    if not args.kind or not args.profile:
        ap.error("--kind and --profile are required to clean up")
    delete = lambda name: subprocess.run(["databricks", *DELETE_COMMANDS[args.kind], name, "--profile", args.profile], check=True)
    run(args.names, owned_names(args.ledger), delete, args.execute)
    return 0


if __name__ == "__main__":
    sys.exit(main())
