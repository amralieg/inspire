import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_opus_on_the_gate_failed_twice_task_and_sonnet_elsewhere_pass():
    s = [{"id": "cls5k2", "model": "opus", "task": "OPUS: gate-failed-twice C65-CLS5K"}, {"id": "w", "model": "sonnet", "task": "build"}]
    assert g.opus_misuse(s) == []


def test_opus_on_any_other_task_is_flagged_by_session():
    out = g.opus_misuse([{"id": "cls5k2", "model": "opus", "task": "new feature"}, {"id": "x", "model": "opus"}])
    assert [p.split(":")[0] for p in out] == ["cls5k2", "x"]
