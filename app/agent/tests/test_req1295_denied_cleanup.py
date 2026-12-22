"""REQ-1295: a walk cleanup whose delete is denied is logged and never stops the rest of the cleanup or fails the walk."""
import importlib.util
import os

LIVE_WALK = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts", "live_walk")
spec = importlib.util.spec_from_file_location("walk_teardown_1295", os.path.join(LIVE_WALK, "walk_teardown.py"))
wt = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wt)

MARK = "walk1295"


def fake_api(denied):
    """Two new Apps carrying the walk marker; deleting the ids in `denied` answers a permission error."""
    calls = []
    apps = [{"name": "app-a", "description": f"made by {MARK}"}, {"name": "app-b", "description": f"made by {MARK}"}]

    def api(method, path, body=None):
        calls.append((method, path))
        if method == "GET" and path.startswith("/api/2.0/apps"):
            return {"apps": apps}
        if method == "GET":
            return {}
        if any(path.endswith("/" + d) for d in denied):
            raise RuntimeError("PERMISSION_DENIED: no delete grant")
        return {}
    return api, calls


def test_a_denied_delete_is_logged_and_the_next_asset_is_still_deleted():
    api, calls = fake_api({"app-a"})
    logs = []
    deleted = wt.teardown(api, {"app": set()}, [MARK], log=logs.append)
    assert deleted == [("app", "app-b")]
    assert any("could not delete app app-a" in l and "PERMISSION_DENIED" in l for l in logs)
    assert ("DELETE", "/api/2.0/apps/app-b") in calls


def test_a_naive_cleanup_that_lets_the_denial_escape_is_caught_by_the_same_check():
    api, _ = fake_api({"app-a"})

    def naive(api, before, markers, log=print):  # planted: no try/except around the delete
        out = []
        for ident in wt.listing(api, "app"):
            wt.delete(api, "app", ident)
            out.append(("app", ident))
        return out

    try:
        naive(api, {"app": set()}, [MARK])
        raise AssertionError("the planted cleanup should have raised")
    except RuntimeError as exc:
        assert "PERMISSION_DENIED" in str(exc)
