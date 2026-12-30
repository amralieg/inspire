"""REQ-1534 (High): every CI run, gate, benchmark and rc_install run is cancelled in a finally when it dies; finished runs and --no-wait runs are left alone."""
import sys
import types

import pytest


@pytest.fixture(autouse=True)
def _sdk_service_types(monkeypatch):
    """The probe builds SDK request objects; the serverless image carries a stubbed SDK, and the cancel path under test needs only objects that accept the same keywords."""
    loose = type("Loose", (), {"__init__": lambda self, **kw: self.__dict__.update(kw)})
    names = {"workspace": {"ImportFormat": types.SimpleNamespace(SOURCE="SOURCE"), "Language": types.SimpleNamespace(PYTHON="PYTHON")},
             "compute": {"Environment": loose},
             "jobs": {"SubmitTask": loose, "NotebookTask": loose, "JobEnvironment": loose}}
    service = types.ModuleType("databricks.sdk.service")
    for name, attrs in names.items():
        mod = types.ModuleType(f"databricks.sdk.service.{name}")
        mod.__dict__.update(attrs)
        setattr(service, name, mod)
        monkeypatch.setitem(sys.modules, f"databricks.sdk.service.{name}", mod)
    monkeypatch.setitem(sys.modules, "databricks.sdk.service", service)


from test_serverless_ci import (  # noqa: F401
    test_req1534_a_gate_that_raises_mid_wait_cancels_every_run_it_submitted,
    test_req1534_a_killed_single_run_is_cancelled_and_a_finished_one_is_left_alone,
    test_req1534_no_wait_keeps_the_runs_for_the_caller,
    test_req1534_created_registry_deletes_every_kind_newest_first_even_when_one_delete_fails,
    test_req1534_benchmark_startup_probe_cancels_its_runs_when_it_dies_mid_wait,
    test_req1534_benchmark_discover_ab_submit_cancels_the_runs_already_submitted_on_failure,
    test_req1534_rc_install_runs_are_cancelled_when_the_install_is_killed_mid_wait,
)


def test_req1534_startup_probe_submits_when_the_sdk_has_no_compute_module(monkeypatch):
    import importlib.util, os
    monkeypatch.delitem(sys.modules, "databricks.sdk.service.compute")
    monkeypatch.delattr(sys.modules["databricks.sdk.service"], "compute")
    path = os.path.join(os.path.dirname(__file__), "scripts", "startup_probe.py")
    sys.path.insert(0, os.path.dirname(path))
    spec = importlib.util.spec_from_file_location("startup_probe_nocompute", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    seen = {}
    ws = types.SimpleNamespace(jobs=types.SimpleNamespace(submit=lambda **kw: seen.update(kw) or types.SimpleNamespace(run_id=7)))
    assert mod._submit(ws, "/x/nb", "r") == 7
    assert seen["environments"][0].spec == {"environment_version": mod.ENVIRONMENT_VERSION}
