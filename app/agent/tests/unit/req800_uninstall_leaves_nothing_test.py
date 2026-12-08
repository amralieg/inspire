"""REQ-800: after Uninstall all, nothing the generated use case created is left in the workspace: no App, no job (with its schedule), no
build job, no dashboard, no Genie space, no notebook. A stateful workspace stub records what the build created; the real uninstall runs
against it, and the test reads what remains. The live "jobs run, goals met" half needs a workspace and is not covered here."""
import contextlib

from v143_vibes_test import _locked
from v354_build_jobs_uninstall_test import SESSION, UC, _job

NOTEBOOK = "/W/acme/nb"
APP, DASHBOARD, SPACE, JOB = "churn-desk", "d1", "g1", 77


class _Workspace:
    """What a finished build leaves behind, and the REST calls that remove it. Any call it does not know answers {}."""

    def __init__(self):
        self.apps, self.dashboards, self.spaces, self.notebooks = {APP}, {DASHBOARD}, {SPACE}, {NOTEBOOK}
        self.jobs = {JOB: {"schedule": {"quartz_cron_expression": "0 0 8 * * ?"}}, 11: {}, 12: {}}
        self.build_jobs = [_job(11, 1), _job(12, 2)]
        self.deletes = []

    def remaining(self):
        return {"apps": self.apps, "dashboards": self.dashboards, "spaces": self.spaces, "notebooks": self.notebooks, "jobs": set(self.jobs)}

    def __call__(self, method, path, body=None, query=None):
        if method == "GET" and path == "/api/2.2/jobs/list":
            return {"jobs": [j for j in self.build_jobs if j["job_id"] in self.jobs]}
        if method == "GET" and path == f"/api/2.0/apps/{APP}":
            if APP not in self.apps:
                raise RuntimeError("RESOURCE_DOES_NOT_EXIST: app not found")
            return {"name": APP}
        if method == "POST" and path == "/api/2.2/jobs/delete":
            self.deletes.append(("job", body["job_id"]))
            self.jobs.pop(int(body["job_id"]), None)
        elif method == "POST" and path == "/api/2.0/workspace/delete":
            self.deletes.append(("notebook", body["path"]))
            self.notebooks.discard(body["path"])
        elif method == "DELETE":
            kind, store = next((k, s) for k, s, p in (("app", self.apps, "/api/2.0/apps/"), ("dashboard", self.dashboards, "/api/2.0/lakeview/dashboards/"),
                                                       ("space", self.spaces, "/api/2.0/genie/spaces/")) if path.startswith(p))
            self.deletes.append((kind, path.rsplit("/", 1)[1]))
            store.discard(path.rsplit("/", 1)[1])
        return {}


def test_uninstall_all_leaves_no_app_job_schedule_build_job_dashboard_space_or_notebook(agent_ns):
    inst, _previous = _locked(agent_ns)
    workspace = inst._implement_api = _Workspace()
    inst.implement_table = ""
    inst._implement_asset_lock = lambda *a, **k: contextlib.nullcontext()
    inst._implement_holders_checked = lambda *a, **k: []
    inst._implement_owns_app = lambda *a, **k: True
    inst._implement_lakebase_listed = lambda *a, **k: set()
    inst._implement_output_dirs = lambda *a, **k: []
    inst._implement_remove_use_case_dir = lambda *a, **k: []
    inst._implement_warehouse_note = lambda key: ""
    carried = {"notebook_path": NOTEBOOK, "job_id": JOB, "app_name": APP, "dashboard_id": DASHBOARD, "genie_space_id": SPACE}
    assert any(workspace.remaining().values())
    assert inst._implement_uninstall((SESSION, UC, 4), carried, {}) == agent_ns["IMPLEMENT_UNINSTALLED"]
    assert workspace.remaining() == {"apps": set(), "dashboards": set(), "spaces": set(), "notebooks": set(), "jobs": set()}, workspace.deletes
    assert sorted(workspace.deletes, key=str) == sorted([("app", APP), ("dashboard", DASHBOARD), ("space", SPACE), ("notebook", NOTEBOOK),
                                                         ("job", JOB), ("job", 11), ("job", 12)], key=str)
    assert inst.updates[-1]["status_message"] == "", "nothing was left that needs the user's hands"
