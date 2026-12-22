import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import ci_status  # noqa: E402


def _j(name, concl):
    return {"name": name, "status": "completed", "conclusion": concl}


def test_new_failures_counts_only_jobs_that_fail_on_head_and_not_on_base():
    base = [_j("a", "failure"), _j("b", "success"), _j("c", "success")]
    head = [_j("a", "failure"), _j("b", "failure"), _j("c", "success"), _j("d", "failure")]
    assert ci_status.new_failures(base, head) == ["b", "d"]


def test_no_new_failures_when_head_matches_base():
    jobs = [_j("a", "failure"), _j("b", "success")]
    assert ci_status.new_failures(jobs, jobs) == []
