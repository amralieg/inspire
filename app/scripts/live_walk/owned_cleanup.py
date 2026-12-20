"""C93-CLEANUP-COLLISION: the one cleanup path for walk and builder assets (Apps, jobs, schemas, Genie spaces, dashboards, alerts).
A cleanup deletes only an exact name the caller recorded itself (a ledger file it appended to when it created the asset).
A name that is not in the ledger, a name with a wildcard, and any shared walk App (inspire-live-walk-sales*) is refused with a logged reason.
A dry-run list is printed before any delete. Never select assets by prefix, glob or list-and-filter.

  python3 owned_cleanup.py --ledger L --record NAME                 # after creating NAME
  python3 owned_cleanup.py --ledger L --kind app --profile P NAME   # dry run: prints the plan only
  python3 owned_cleanup.py --ledger L --kind app --profile P NAME --execute
"""
import argparse, contextlib, json, os, re, signal, subprocess, sys, threading, time, uuid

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


class RunScope:
    """REQ-1534: every CI run, walk and benchmark deletes what it created, whether it passes, raises or is killed.
    Each resource is stamped with the run id (stamp(name) gives a name suffix; tag_value() a tag) and appended to a ledger
    (one JSON line, kept on disk so a later sweep can finish a run that was SIGKILLed). `with scope:` runs cleanup() in a
    finally path and turns SIGTERM, SIGINT and SIGHUP into SystemExit so that path runs on a kill too.
    deleters: kind -> callable(id) (the SDK or CLI call). Shared walk Apps (PROTECTED) are never deleted."""
    SIGNALS = (signal.SIGTERM, signal.SIGINT, signal.SIGHUP)

    def __init__(self, deleters, run_id=None, ledger=None, log=print):
        self.run_id = run_id or time.strftime("%Y%m%dT%H%M%S", time.gmtime()) + "-" + uuid.uuid4().hex[:6]
        self.deleters, self.log, self.ledger = deleters, log, ledger
        self.resources, self.failed, self._old = [], [], {}

    def stamp(self, name):
        return f"{name}-{self.run_id}"

    def tag_value(self):
        return self.run_id

    def track(self, kind, ident):
        if kind not in self.deleters:
            raise ValueError(f"no deleter for kind {kind!r}")
        ident = str(ident)
        self.resources.append((kind, ident))
        if self.ledger:
            with open(self.ledger, "a", encoding="utf-8") as handle:
                handle.write(json.dumps({"run_id": self.run_id, "kind": kind, "id": ident}) + "\n")
        return ident

    def release(self, kind, ident):
        """The resource is meant to outlive the run (--no-wait submit, an App a later walk uses): it is not cleaned up."""
        self.resources = [r for r in self.resources if r != (kind, str(ident))]

    def cleanup(self):
        """Deletes every tracked resource, newest first; one failure never stops the others. Returns the ones it could not delete."""
        pending, self.resources, self.failed = self.resources, [], []
        for kind, ident in reversed(pending):
            if kind == "app" and PROTECTED.match(ident):
                self.log(f"  REFUSED {ident}: a shared live-walk App that other sessions use")
                continue
            try:
                self.deleters[kind](ident)
                self.log(f"  deleted {kind} {ident} (run {self.run_id})")
            except Exception as exc:  # noqa: BLE001  cleanup must reach every resource
                self.failed.append((kind, ident))
                self.log(f"  CLEANUP FAILED {kind} {ident} (run {self.run_id}): {exc}")
        return self.failed

    def _on_signal(self, signum, _frame):
        raise SystemExit(128 + signum)

    def __enter__(self):
        if threading.current_thread() is threading.main_thread():
            for sig in self.SIGNALS:
                self._old[sig] = signal.signal(sig, self._on_signal)
        return self

    def __exit__(self, *_exc):
        try:
            self.cleanup()
        finally:
            for sig, old in self._old.items():
                signal.signal(sig, old)
            self._old = {}
        return False


def cli_deleters(profile):
    """kind -> a delete through the Databricks CLI with `profile`, for every kind owned_cleanup knows."""
    return {kind: (lambda ident, cmd=cmd: subprocess.run(["databricks", *cmd, str(ident), "--profile", profile], check=True,
                                                         stdout=subprocess.DEVNULL)) for kind, cmd in DELETE_COMMANDS.items()}


def sweep_ledger(ledger, run_id, deleters, log=print):
    """Finishes the cleanup of a run that died without its finally path (SIGKILL, Arclet stop): deletes what the ledger holds for run_id."""
    scope = RunScope(deleters, run_id=run_id, log=log)
    if os.path.exists(ledger):
        with open(ledger, encoding="utf-8") as handle:
            for line in handle:
                row = json.loads(line)
                if row.get("run_id") == run_id and row.get("kind") in deleters:
                    scope.resources.append((row["kind"], row["id"]))
    return scope.cleanup()


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--ledger", required=True)
    ap.add_argument("--record", metavar="NAME")
    ap.add_argument("--kind", choices=sorted(DELETE_COMMANDS))
    ap.add_argument("--profile")
    ap.add_argument("--execute", action="store_true")
    ap.add_argument("names", nargs="*")
    args = ap.parse_args(argv)
    if args.record:
        record(args.ledger, args.record)
        return 0
    if not args.kind or not args.profile:
        ap.error("--kind and --profile are required to clean up")
    delete = lambda name: subprocess.run(["databricks", *DELETE_COMMANDS[args.kind], name, "--profile", args.profile], check=True)
    run(args.names, owned_names(args.ledger), delete, args.execute)
    return 0


if __name__ == "__main__":
    sys.exit(main())
