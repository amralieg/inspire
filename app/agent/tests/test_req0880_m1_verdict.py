import datetime
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import m1_verdict  # noqa: E402

T = datetime.datetime


def test_internal_error_reruns_at_once():
    assert m1_verdict.next_action("INTERNAL_ERROR", T(2026, 12, 13, 16, 0)) == "RERUN_SCRATCH"


def test_cutoff_forces_post_and_early_running_waits():
    assert m1_verdict.next_action("RUNNING", T(2026, 12, 13, 18, 0)) == "POST_VERDICT"
    assert m1_verdict.next_action("RUNNING", T(2026, 12, 13, 17, 0)) == "WAIT"


def test_merge_or_hold():
    assert m1_verdict.verdict(True, True) == "MERGE"
    assert m1_verdict.verdict(True, False) == "HOLD"
