"""REQ-1560: a walk or CI harness deletes every App, job, dashboard, Genie space and alert it created, in a finally step, even when it throws.
Ownership is a marker, never a time window: every walk, builder and coordinator runs as the same user, so "new since the walk began" is not proof.
An asset is deleted only when it is new since the snapshot AND its listing names one of the walk's markers (the walk id, or an Inspire session id
the walk started: the product writes "(session <sid>)" in a use-case App description and /session_<sid>/ in its source path). No marker, no delete.
The REST call is injected as `api(method, path, body)` so tests need no workspace."""
import json, re, subprocess

# Release, demo and shared Apps; the real names carry the inspire- prefix (inspire-rc2g-aws), so the prefix is optional. c98-q329 and c98-q670 are kept by the Governor.
PROTECTED = re.compile(r"^(inspire-)?(ai|rc2g|upg|showcase|semunity-|live-walk-sales|c98-mvp-)|^inspire-c98-q(329|670)$")
# kind -> (list path, key of the list in the answer, id field, delete (method, path with {id}))
KINDS = {
    "app": ("/api/2.0/apps", "apps", "name", ("DELETE", "/api/2.0/apps/{id}")),
    "job": ("/api/2.1/jobs/list?expand_tasks=true", "jobs", "job_id", ("POST", "/api/2.1/jobs/delete")),
    "genie": ("/api/2.0/genie/spaces", "spaces", "space_id", ("DELETE", "/api/2.0/genie/spaces/{id}")),
    "dashboard": ("/api/2.0/lakeview/dashboards", "dashboards", "dashboard_id", ("DELETE", "/api/2.0/lakeview/dashboards/{id}")),
    "alert": ("/api/2.0/alerts", "results", "id", ("DELETE", "/api/2.0/alerts/{id}")),
}


def api_for(profile, run=subprocess.run):
    """api(method, path, body=None) -> parsed json, through the databricks CLI (a laptop or Arclet sweep)."""
    def api(method, path, body=None):
        cmd = ["databricks", "api", method.lower(), path, "--profile", profile] + (["--json", json.dumps(body)] if body is not None else [])
        out = run(cmd, capture_output=True, text=True)
        if out.returncode != 0:
            raise RuntimeError(f"{method} {path} failed: {out.stderr.strip()[:200]}")
        return json.loads(out.stdout) if out.stdout.strip() else {}
    return api


def api_for_sdk(w):
    """The same callable through a WorkspaceClient (inside the walk job, where there is no CLI profile)."""
    return lambda method, path, body=None: w.api_client.do(method, path, body=body) or {}


MIN_MARKER = 4  # a shorter marker would match unrelated text; a marker only matches as a whole token, so "c127w2" never matches "c127w20"


def marker_re(markers):
    ms = [m for m in dict.fromkeys(markers) if m and len(m) >= MIN_MARKER]
    return re.compile(r"(?<![A-Za-z0-9])(?:" + "|".join(re.escape(m) for m in ms) + r")(?![A-Za-z0-9])") if ms else None


def listing(api, kind):
    """{id: the listed item}: the item carries the name, description, paths and tags the marker is read from."""
    path, key, idf, _ = KINDS[kind]
    out, token = {}, None
    while True:
        data = api("GET", path + (("&" if "?" in path else "?") + f"page_token={token}" if token else ""))
        for i in (data.get(key, []) if isinstance(data, dict) else data or []):
            if idf in i:
                out[str(i[idf])] = i
        token = data.get("next_page_token") if isinstance(data, dict) else None
        if not token:
            return out


def delete(api, kind, ident):
    method, path = KINDS[kind][3]
    api(method, path.format(id=ident), {"job_id": int(ident)} if kind == "job" else None)


def snapshot(api, kinds=tuple(KINDS)):
    out = {}
    for kind in kinds:
        try:
            out[kind] = set(listing(api, kind))
        except Exception:  # noqa: BLE001 - a kind the workspace cannot list is not torn down; the sweep reports it
            pass
    return out


def teardown(api, before, markers, log=print):
    """Deletes what is new since `before` AND carries a marker. `markers` is a list or a callable returning one (session ids appear during the walk).
    Never raises: a failed delete is logged and the rest still run. Returns the deleted (kind, id) pairs."""
    pattern = marker_re(markers() if callable(markers) else markers)
    deleted = []
    if not pattern:
        log("  teardown: the walk has no marker (walk id or session id); nothing is deleted")
        return deleted
    for kind, was in before.items():
        try:
            now = listing(api, kind)
        except Exception as exc:  # noqa: BLE001
            log(f"  teardown: cannot list {kind}: {exc}")
            continue
        for ident, item in now.items():
            if ident in was or PROTECTED.match(ident if kind == "app" else "") or not pattern.search(json.dumps(item, default=str)):
                continue
            try:
                delete(api, kind, ident)
                deleted.append((kind, ident))
                log(f"  teardown: deleted {kind} {ident}")
            except Exception as exc:  # noqa: BLE001
                log(f"  teardown: could not delete {kind} {ident}: {exc}")
    return deleted


def session_ids(path):
    """Session ids the walk wrote, one per line, to its session file (WALK_SESSION_FILE)."""
    try:
        return [l.strip() for l in open(path, encoding="utf-8") if l.strip()]
    except OSError:
        return []


def run_with_teardown(walk, api, markers, kinds=tuple(KINDS), log=print, read=None):
    """Runs walk(); the teardown runs in a finally step, so a walk that raises after it created an App still deletes it.
    REQ-1296: read(result) records the walk's R01-R04 rows before anything is deleted (result is None when the walk raised)."""
    before = snapshot(api, kinds)
    result = None
    try:
        result = walk()
        return result
    finally:
        if read is not None:
            try:
                read(result)
            except Exception as exc:  # noqa: BLE001
                log(f"  teardown: could not read the walk results before deleting: {exc}")
        teardown(api, before, markers, log)


def walk_markers(walk_id, session_file):
    """Callable for run_with_teardown: the walk id, the walk's own App name, and every session id the walk wrote to its session file.
    Read at teardown time, because the session ids appear while the walk runs."""
    return lambda: [walk_id, f"inspire-walk-{walk_id}", *session_ids(session_file)]


class Created:
    """REQ-1534: the one registry of what a driver (CI gate, walk, benchmark) creates. `track(kind, id, deleter)` right after each create;
    leaving the `with` block (pass, raise, or SIGTERM turned into SystemExit by `exit_on_sigterm`) runs every deleter, newest first.
    Never raises: a failed deleter is logged and the rest still run. `release(kind, id)` forgets an asset the driver already deleted."""

    def __init__(self, log=print):
        self.items, self.log = [], log

    def track(self, kind, ident, deleter):
        self.items.append((kind, ident, deleter))
        return ident

    def release(self, kind, ident):
        self.items = [i for i in self.items if i[:2] != (kind, ident)]

    def close(self):
        done = []
        while self.items:
            kind, ident, deleter = self.items.pop()
            try:
                deleter(ident)
                done.append((kind, ident))
                self.log(f"  cleanup: deleted {kind} {ident}")
            except Exception as exc:  # noqa: BLE001
                self.log(f"  cleanup: could not delete {kind} {ident}: {exc}")
        return done

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()
        return False


RUN_DONE = ("TERMINATED", "SKIPPED", "INTERNAL_ERROR")


def cancel_when_live(is_done, cancel):
    """Deleter for a submitted run, the one rule for every driver: an ended run is left alone, a live or unknown-state run is cancelled."""
    def deleter(run_id):
        try:
            if is_done(run_id):
                return
        except Exception:  # noqa: BLE001 - state unknown (the workspace that killed the driver): cancel anyway
            pass
        cancel(run_id)
    return deleter


def sdk_run_deleter(w):
    """cancel_when_live through a WorkspaceClient (installers, benchmarks)."""
    def is_done(run_id):
        state = w.jobs.get_run(int(run_id)).state.life_cycle_state
        return str(getattr(state, "value", state)) in RUN_DONE
    return cancel_when_live(is_done, lambda run_id: w.jobs.cancel_run(int(run_id)))


def rest_run_deleter(do):
    """cancel_when_live through do(method, path, query=None, body=None), e.g. ws.api_client.do."""
    return cancel_when_live(lambda r: do("GET", "/api/2.1/jobs/runs/get", query={"run_id": int(r)}).get("state", {}).get("life_cycle_state") in RUN_DONE,
                            lambda r: do("POST", "/api/2.1/jobs/runs/cancel", body={"run_id": int(r)}))


def exit_on_sigterm():
    """A killed driver (SIGTERM) raises SystemExit so its finally blocks, and `Created.close`, run."""
    import signal
    signal.signal(signal.SIGTERM, lambda *_: (_ for _ in ()).throw(SystemExit(143)))
