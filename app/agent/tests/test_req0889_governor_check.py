import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_each_failure_triaged_by_haiku_with_a_fix_or_defect_passes():
    t = [{"run": "mvp", "defect": "D-1", "model": "haiku"}, {"run": "mvp2", "fix": "abc", "rerun": True, "model": "haiku"}]
    assert g.triage_violations(["mvp", "mvp2"], t) == []


def test_an_untriaged_failure_a_rerun_without_a_fix_and_a_non_haiku_triage_are_each_flagged():
    t = [{"run": "a", "defect": "D-1", "rerun": True, "model": "haiku"}, {"run": "b", "defect": "D-2", "model": "opus"}]
    assert g.triage_violations(["a", "b", "c"], t) == ["a: rerun without a fix", "b: triage not done by a haiku scout", "c: no fix or filed defect"]
