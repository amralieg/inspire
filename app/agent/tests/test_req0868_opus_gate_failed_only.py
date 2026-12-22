import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import coord_policy  # noqa: E402


def test_opus_only_for_the_gate_failed_twice_tag():
    assert coord_policy.model_for("OPUS: gate-failed-twice CI red twice") == "opus"


def test_every_other_task_or_tag_stays_off_opus():
    assert coord_policy.model_for("") == "sonnet"
    assert coord_policy.model_for("OPUS: review diff") == "sonnet"
