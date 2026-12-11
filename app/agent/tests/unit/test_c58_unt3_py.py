"""c58 unt3 coverage: REQ-198 and REQ-213 (UNTESTED rows 21-30 of coord47/coverage_map.md)."""
import subprocess
import sys
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent


def test_req_198_the_run_start_guard_inlined_into_a_generated_notebook_resolves_every_name_it_uses(agent_ns):
    # Success: a generated notebook built from its inlined sources alone reaches the guard (InspireRunStop), never a NameError.
    from v207_app_reads_after_build_test import _inlined
    notebook = {"__name__": "generated"}
    exec(compile(_inlined(agent_ns), "<generated>", "exec"), notebook)
    for name in ("INSPIRE_ONE_MODEL_FAMILIES", "TECHNIQUE_EXECUTION_FAMILY"):
        assert name in notebook, f"{name} must be inlined into the generated notebook"
    notebook["INSPIRE_RUN"] = {"grouping": {"one_model": True}}
    with pytest.raises(notebook["InspireRunStop"]):
        notebook["inspire_group_records"](None, group_by="region")


@pytest.mark.parametrize("suite", [
    "v120_metadata_only_guard_test.py",
    "v172_message_interpolation_gate_test.py",
    "v120_artifacts_translation_test.py",
    "rc13_data_filters_test.py",
])
def test_req_213_the_full_suite_regressions_stay_fixed_in_each_named_file(suite):
    # Success: the files that carried the 35 regressions pass as a whole.
    run = subprocess.run([sys.executable, "-m", "pytest", "-q", "-x", "-p", "no:cacheprovider", str(HERE / suite)],
                         capture_output=True, text=True, cwd=str(HERE.parent.parent))
    assert run.returncode == 0, run.stdout[-1500:] + run.stderr[-500:]
