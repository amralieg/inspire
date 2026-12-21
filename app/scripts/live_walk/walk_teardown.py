"""REQ-1560: a walk or CI harness deletes every App, job, dashboard, Genie space and alert it created, in a finally step, even when it throws.
snapshot() lists each kind before the walk; the finally step lists again and deletes only what is new, was created by the walk principal when the
listing names a creator, and is not a protected release, demo or in-use App. The REST call is injected as `api(method, path, body)` so tests need no workspace."""
import json, re, subprocess

PROTECTED = re.compile(r"^(inspire-ai|rc2g|upg|showcase|semunity-|inspire-live-walk-sales|inspire-c98-mvp-)")
# kind -> (list path, key of the list in the answer, id field, creator field, delete (method, path with {id}))
KINDS = {
    "app": ("/api/2.0/apps", "apps", "name", "creator", ("DELETE", "/api/2.0/apps/{id}")),
    "job": ("/api/2.1/jobs/list", "jobs", "job_id", "creator_user_name", ("POST", "/api/2.1/jobs/delete")),
    "genie": ("/api/2.0/genie/spaces", "spaces", "space_id", None, ("DELETE", "/api/2.0/genie/spaces/{id}")),
    "dashboard": ("/api/2.0/lakeview/dashboards", "dashboards", "dashboard_id", None, ("DELETE", "/api/2.0/lakeview/dashboards/{id}")),
    "alert": ("/api/2.0/alerts", "results", "id", "owner_user_name", ("DELETE", "/api/2.0/alerts/{id}")),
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


def listing(api, kind):
    path, key, idf, creatorf, _ = KINDS[kind]
    out, token = {}, None
    while True:
        data = api("GET", path + (f"?page_token={token}" if token else ""))
        for i in (data.get(key, []) if isinstance(data, dict) else data or []):
            if idf in i:
                out[str(i[idf])] = i.get(creatorf) if creatorf else None
        token = data.get("next_page_token") if isinstance(data, dict) else None
        if not token:
            return out


def delete(api, kind, ident):
    method, path = KINDS[kind][4]
    api(method, path.format(id=ident), {"job_id": int(ident)} if kind == "job" else None)


def snapshot(api, kinds=tuple(KINDS)):
    out = {}
    for kind in kinds:
        try:
            out[kind] = listing(api, kind)
        except Exception:  # noqa: BLE001 - a kind the workspace cannot list is not torn down; the sweep reports it
            pass
    return out


def teardown(api, before, principal=None, log=print):
    """Deletes what is new since `before`. Never raises: a failed delete is logged and the rest still run. Returns the deleted (kind, id) pairs."""
    deleted = []
    for kind, was in before.items():
        try:
            now = listing(api, kind)
        except Exception as exc:  # noqa: BLE001
            log(f"  teardown: cannot list {kind}: {exc}")
            continue
        for ident, creator in now.items():
            if ident in was or (kind == "app" and PROTECTED.match(ident)):
                continue
            if principal and creator and creator != principal:
                continue
            try:
                delete(api, kind, ident)
                deleted.append((kind, ident))
                log(f"  teardown: deleted {kind} {ident}")
            except Exception as exc:  # noqa: BLE001
                log(f"  teardown: could not delete {kind} {ident}: {exc}")
    return deleted


def run_with_teardown(walk, api, principal=None, kinds=tuple(KINDS), log=print):
    """Runs walk(); the teardown runs in a finally step, so a walk that raises after it created an App still deletes it."""
    before = snapshot(api, kinds)
    try:
        return walk()
    finally:
        teardown(api, before, principal, log)
