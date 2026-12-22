import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import failure_triage  # noqa: E402


def test_each_failure_gets_fix_or_defect_and_no_rerun_without_fix():
    r = failure_triage.triage([{"run": "r1", "fix": "x"}, {"run": "r2"}])
    assert [(x["action"], x["rerun"]) for x in r] == [("FIX", True), ("FILE_DEFECT", False)]
