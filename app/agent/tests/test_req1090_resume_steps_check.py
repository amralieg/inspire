import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import resume_steps_check  # noqa: E402


def test_unfinished_resume_step_flagged_and_all_done_kept():
    assert resume_steps_check.missing_steps(resume_steps_check.STEPS) == []
    assert resume_steps_check.missing_steps(["RECEIVED"])[0] == "HEARTBEAT cron: not done"
    assert len(resume_steps_check.missing_steps(["RECEIVED"])) == 5
