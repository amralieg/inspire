"""REQ-1534 (High): every CI run, gate, benchmark and rc_install run is cancelled in a finally when it dies; finished runs and --no-wait runs are left alone."""
import sys
import types

import pytest


@pytest.fixture(autouse=True)
def _sdk_workspace_enums(monkeypatch):
    """The probe imports ImportFormat and Language from the SDK; the serverless image (and a stubbed run) may lack them, and the cancel path under test needs only their names."""
    try:
        from databricks.sdk.service.workspace import ImportFormat, Language  # noqa: F401
        return
    except ImportError:
        pass
    mod = types.ModuleType("databricks.sdk.service.workspace")
    mod.ImportFormat = types.SimpleNamespace(SOURCE="SOURCE")
    mod.Language = types.SimpleNamespace(PYTHON="PYTHON")
    monkeypatch.setitem(sys.modules, "databricks.sdk.service.workspace", mod)


from test_serverless_ci import (  # noqa: F401
    test_req1534_a_gate_that_raises_mid_wait_cancels_every_run_it_submitted,
    test_req1534_a_killed_single_run_is_cancelled_and_a_finished_one_is_left_alone,
    test_req1534_no_wait_keeps_the_runs_for_the_caller,
    test_req1534_created_registry_deletes_every_kind_newest_first_even_when_one_delete_fails,
    test_req1534_benchmark_startup_probe_cancels_its_runs_when_it_dies_mid_wait,
    test_req1534_benchmark_discover_ab_submit_cancels_the_runs_already_submitted_on_failure,
    test_req1534_rc_install_runs_are_cancelled_when_the_install_is_killed_mid_wait,
)
