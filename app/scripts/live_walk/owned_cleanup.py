"""C93-CLEANUP-COLLISION: the one cleanup path for walk and builder assets (Apps, jobs, schemas, Genie spaces, dashboards, alerts).
A cleanup deletes only an exact name the caller recorded itself (a ledger file it appended to when it created the asset).
A name that is not in the ledger, a name with a wildcard, and any shared walk App (inspire-live-walk-sales*) is refused with a logged reason.
A dry-run list is printed before any delete. Never select assets by prefix, glob or list-and-filter.

  python3 owned_cleanup.py --ledger L --record NAME                 # after creating NAME
  python3 owned_cleanup.py --ledger L --kind app --profile P NAME   # dry run: prints the plan only
  python3 owned_cleanup.py --ledger L --kind app --profile P NAME --execute
"""
import argparse, atexit, contextlib, fcntl, os, re, signal, subprocess, sys, threading, uuid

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


@contextlib.contextmanager
def _locked(ledger):
    """REQ-1534: one exclusive flock on a sidecar file serialises every ledger read-modify-write (register, release, sweep)."""
    with open(ledger + ".lock", "a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        try:
            yield
        finally:
            fcntl.flock(lock, fcntl.LOCK_UN)


def _rewrite(ledger, rows):
    tmp = "%s.%d.tmp" % (ledger, os.getpid())
    with open(tmp, "w", encoding="utf-8") as handle:
        handle.writelines("\t".join(row) + "\n" for row in rows)
    os.replace(tmp, ledger)


def _read_rows(ledger):
    if not os.path.exists(ledger):
        return []
    with open(ledger, encoding="utf-8") as handle:
        return [line.rstrip("\n").split("\t") for line in handle if line.strip()]


def sweep_ledger(ledger, run_id, delete, log=print):
    """Deletes exactly the ledger rows stamped run_id (tab-separated run_id, kind, id); other run ids are never touched.
    A failed delete (any exception, a signal's SystemExit included) is logged and kept in the ledger so a later sweep retries it.
    The lock is held per row for the rewrite only, never across a delete, so a concurrent run keeps appending. Returns the ids still left."""
    if not run_id:
        return []
    with _locked(ledger):
        mine = [row for row in _read_rows(ledger) if len(row) == 3 and row[0] == run_id]
    mine_left = []
    for row in mine:
        try:
            delete(row[1], row[2])
            log("  deleted %s %s (run %s)" % (row[1], row[2], run_id))
        except BaseException as exc:  # noqa: BLE001 - a second signal must not abort the sweep
            log("  FAILED to delete %s %s: %r" % (row[1], row[2], exc))
            mine_left.append(row[2])
            continue
        with _locked(ledger):
            _rewrite(ledger, [r for r in _read_rows(ledger) if r != row])
    return mine_left


class RunAssets:
    """REQ-1534: every dashboard, Genie space, alert and job (and in-flight run) a CI run, walk or benchmark creates is
    recorded with its run id stamp and deleted when the run ends: normal exit, exception, SIGTERM or SIGINT.
    delete(kind, id) removes one asset. The ledger file is shared; every change to it holds a file lock; only rows stamped with this run id are deleted.
    Signals are ignored while the sweep runs (a second TERM or Ctrl-C never aborts it) and the atexit backstop is removed only after the sweep returns."""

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
        row = [self.run_id, kind, str(asset_id)]
        with _locked(self.ledger):
            if row in _read_rows(self.ledger):  # registered already (a submit wrapper, then its waiter): one row, one delete
                return
            with open(self.ledger, "a", encoding="utf-8") as handle:
                handle.write("\t".join(row) + "\n")

    def release(self, kind, asset_id):
        """The asset is already gone (for example a run that finished): drop its row without deleting."""
        with _locked(self.ledger):
            _rewrite(self.ledger, [r for r in _read_rows(self.ledger) if r != [self.run_id, kind, str(asset_id)]])

    def cleanup(self):
        saved = {}
        if threading.current_thread() is threading.main_thread():
            for sig in (signal.SIGTERM, signal.SIGINT):
                saved[sig] = signal.signal(sig, signal.SIG_IGN)
        try:
            return sweep_ledger(self.ledger, self.run_id, self.delete, self.log)
        finally:
            for sig, old in saved.items():
                signal.signal(sig, old)

    @contextlib.contextmanager
    def submitting(self):
        """REQ-1534: wrap a submit and its register(): a TERM or INT that arrives in between is held until the id is in the ledger, so the sweep sees it."""
        if threading.current_thread() is not threading.main_thread():
            yield
            return
        old = signal.pthread_sigmask(signal.SIG_BLOCK, {signal.SIGTERM, signal.SIGINT})
        try:
            yield
        finally:
            signal.pthread_sigmask(signal.SIG_SETMASK, old)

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
            atexit.unregister(self.cleanup)
        finally:
            for sig, old in self._old.items():
                signal.signal(sig, old)
        return False


CLI_DELETE = {"dashboard": ["lakeview", "trash"], "genie": ["genie", "trash-space"], "alert": ["alerts", "delete"],
              "job": ["jobs", "delete"], "run": ["jobs", "cancel-run"]}


CLI_TIMEOUT_S = 120


def _default_signals():
    """In the child: the sweep ignores TERM and INT; a hung databricks call must still stop on them."""
    for sig in (signal.SIGTERM, signal.SIGINT):
        signal.signal(sig, signal.SIG_DFL)


def cli(cmd, timeout=CLI_TIMEOUT_S):
    """One databricks call with default signals and a timeout; a timeout raises, so its sweep row fails and stays in the ledger."""
    return subprocess.run(cmd, check=True, timeout=timeout, preexec_fn=_default_signals)


def run_ledger():
    """One known per-user ledger for in-flight runs, so a run kept after a failed cancel can be swept with --sweep-run and no temp dir leaks per run."""
    import tempfile
    d = os.path.join(tempfile.gettempdir(), "run_assets_%d" % os.getuid())
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, "ledger.tsv")


def run_assets(stamp, cancel, log=print):
    """REQ-1534: RunAssets for in-flight runs; cancel(run_id) cancels one. A failed cancel prints the ledger and the sweep command."""
    ledger = run_ledger()
    stamp = "%s-%s" % (stamp, uuid.uuid4().hex[:8])  # a reused pid (or the same sha) never shares a stamp, so it never sweeps a dead process's rows

    def logged(msg):
        log(msg)
        if "FAILED" in msg:
            log("  kept in %s: owned_cleanup.py --ledger %s --sweep-run %s --profile <profile>" % (ledger, ledger, stamp))
    return RunAssets(stamp, lambda kind, rid: cancel(rid), ledger, logged)


def cli_deleter(profile, timeout=CLI_TIMEOUT_S):
    def delete(kind, asset_id):
        prof = profile
        if kind == "run" and ":" in asset_id:  # a gate's run rows are "<profile>:<run id>"
            prof, _, asset_id = asset_id.rpartition(":")
        cli(["databricks", *CLI_DELETE[kind], asset_id, "--profile", prof], timeout)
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
    delete = lambda name: cli(["databricks", *DELETE_COMMANDS[args.kind], name, "--profile", args.profile])
    run(args.names, owned_names(args.ledger), delete, args.execute)
    return 0


if __name__ == "__main__":
    sys.exit(main())
