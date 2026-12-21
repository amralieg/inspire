"""REQ-445 (sealed duplicate REQ-1106): Uninstall of the generated App from the Build page removes the App and everything it made, and only that.
Must-keep: the real uninstall against a stateful workspace stub leaves nothing. Must-fail: an App the install does not own is not deleted."""
import contextlib

from req800_uninstall_leaves_nothing_test import APP, DASHBOARD, JOB, NOTEBOOK, SPACE, _Workspace
from v143_vibes_test import _locked
from v354_build_jobs_uninstall_test import SESSION, UC


def _uninstall(agent_ns, owns):
    inst, _previous = _locked(agent_ns)
    workspace = inst._implement_api = _Workspace()
    inst.implement_table = ""
    inst._implement_asset_lock = lambda *a, **k: contextlib.nullcontext()
    inst._implement_holders_checked = lambda *a, **k: []
    inst._implement_owns_app = lambda *a, **k: owns
    inst._implement_lakebase_listed = lambda *a, **k: set()
    inst._implement_output_dirs = lambda *a, **k: []
    inst._implement_remove_use_case_dir = lambda *a, **k: []
    inst._implement_warehouse_note = lambda key: ""
    carried = {"notebook_path": NOTEBOOK, "job_id": JOB, "app_name": APP, "dashboard_id": DASHBOARD, "genie_space_id": SPACE}
    inst._implement_uninstall((SESSION, UC, 4), carried, {})
    return workspace


def test_req445_req1106_uninstall_from_build_page_removes_the_generated_app_and_its_assets(agent_ns):
    assert _uninstall(agent_ns, True).remaining() == {"apps": set(), "dashboards": set(), "spaces": set(), "notebooks": set(), "jobs": set()}


def test_req445_req1106_uninstall_keeps_an_app_the_install_does_not_own(agent_ns):
    assert APP in _uninstall(agent_ns, False).apps
