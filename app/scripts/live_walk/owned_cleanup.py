"""C93-CLEANUP-COLLISION: the one cleanup path for walk and builder assets (Apps, jobs, schemas, Genie spaces, dashboards, alerts).
A cleanup deletes only an exact name the caller recorded itself (a ledger file it appended to when it created the asset).
A name that is not in the ledger, a name with a wildcard, and any shared walk App (inspire-live-walk-sales*) is refused with a logged reason.
A dry-run list is printed before any delete. Never select assets by prefix, glob or list-and-filter.

  python3 owned_cleanup.py --ledger L --record NAME                 # after creating NAME
  python3 owned_cleanup.py --ledger L --kind app --profile P NAME   # dry run: prints the plan only
  python3 owned_cleanup.py --ledger L --kind app --profile P NAME --execute
"""
import argparse, atexit, contextlib, os, re, signal, subprocess, sys, threading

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


class AppCreateRefused(RuntimeError):
    """D-C109-1: agents never create or delete Apps; a harness reuses an existing scratch App."""


def refuse_app_create(name=""):
    raise AppCreateRefused("refused to create App %r: reuse an existing scratch App (D-C109-1)" % name)


def require_existing_app(name, exists):
    """Returns name when the scratch App exists; refuses (never creates) otherwise."""
    if not exists(name):
        refuse_app_create(name)
    return name


STAMPED_KINDS = ("dashboard", "genie", "alert", "job", "run")


def sweep_ledger(ledger, run_id, delete, log=print):
    """Deletes exactly the ledger rows stamped run_id (tab-separated run_id, kind, id); other run ids are never touched.
    A failed delete is logged and kept in the ledger so a later sweep retries it. Returns the ids still left."""
    if not run_id or not os.path.exists(ledger):
        return []
    with open(ledger, encoding="utf-8") as handle:
        rows = [line.rstrip("\n").split("\t") for line in handle if line.strip()]
    left, mine_left = [], []
    for row in rows:
        if len(row) == 3 and row[0] == run_id:
            try:
                delete(row[1], row[2])
                log("  deleted %s %s (run %s)" % (row[1], row[2], run_id))
                continue
            except Exception as exc:
                log("  FAILED to delete %s %s: %s" % (row[1], row[2], exc))
                mine_left.append(row[2])
        left.append(row)
    with open(ledger, "w", encoding="utf-8") as handle:
        handle.writelines("\t".join(row) + "\n" for row in left)
    return mine_left


class RunAssets:
    """REQ-1534: every dashboard, Genie space, alert and job (and in-flight run) a CI run, walk or benchmark creates is
    recorded with its run id stamp and deleted when the run ends: normal exit, exception, SIGTERM or SIGINT.
    delete(kind, id) removes one asset. The ledger file is shared and append-only; only rows stamped with this run id are deleted."""

    def __init__(self, run_id, delete, ledger, log=print):
        if not run_id:
            raise ValueError("run_id is required")
        self.run_id, self.delete, self.ledger, self.log = run_id, delete, ledger, log
        self._old = {}

    def register(self, kind, asset_id):
        if kind == "app":
            refuse_app_create(asset_id)
        if kind not in STAMPED_KINDS:
            raise ValueError("unknown asset kind %r" % kind)
        with open(self.ledger, "a", encoding="utf-8") as handle:
            handle.write("%s\t%s\t%s\n" % (self.run_id, kind, asset_id))

    def release(self, kind, asset_id):
        """The asset is already gone (for example a run that finished): drop its row without deleting."""
        if os.path.exists(self.ledger):
            with open(self.ledger, encoding="utf-8") as handle:
                rows = [l for l in handle if l.rstrip("\n") != "%s\t%s\t%s" % (self.run_id, kind, asset_id)]
            with open(self.ledger, "w", encoding="utf-8") as handle:
                handle.writelines(rows)

    def cleanup(self):
        return sweep_ledger(self.ledger, self.run_id, self.delete, self.log)

    def _on_signal(self, signum, _frame):
        self.log("signal %s: cleaning up run %s" % (signum, self.run_id))
        raise SystemExit(128 + signum)

    def __enter__(self):
        if threading.current_thread() is threading.main_thread():
            for sig in (signal.SIGTERM, signal.SIGINT):
                self._old[sig] = signal.signal(sig, self._on_signal)
        atexit.register(self.cleanup)
        return self

    def __exit__(self, *exc):
        try:
            self.cleanup()
        finally:
            atexit.unregister(self.cleanup)
            for sig, old in self._old.items():
                signal.signal(sig, old)
        return False


CLI_DELETE = {"dashboard": ["lakeview", "trash"], "genie": ["genie", "trash-space"], "alert": ["alerts", "delete"],
              "job": ["jobs", "delete"], "run": ["jobs", "cancel-run"]}


def cli_deleter(profile):
    def delete(kind, asset_id):
        subprocess.run(["databricks", *CLI_DELETE[kind], asset_id, "--profile", profile], check=True)
    return delete


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--ledger", required=True)
    ap.add_argument("--record", metavar="NAME")
    ap.add_argument("--sweep-run", metavar="RUN_ID", help="delete every ledger row stamped RUN_ID (needs --profile)")
    ap.add_argument("--kind", choices=sorted(DELETE_COMMANDS))
    ap.add_argument("--profile")
    ap.add_argument("--execute", action="store_true")
    ap.add_argument("names", nargs="*")
    args = ap.parse_args(argv)
    if args.record:
        record(args.ledger, args.record)
        return 0
    if args.sweep_run:
        if not args.profile:
            ap.error("--profile is required to sweep")
        return 1 if sweep_ledger(args.ledger, args.sweep_run, cli_deleter(args.profile)) else 0
    if not args.kind or not args.profile:
        ap.error("--kind and --profile are required to clean up")
    delete = lambda name: subprocess.run(["databricks", *DELETE_COMMANDS[args.kind], name, "--profile", args.profile], check=True)
    run(args.names, owned_names(args.ledger), delete, args.execute)
    return 0


if __name__ == "__main__":
    sys.exit(main())
