import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_one_haiku_scout_call_per_sweep_passes():
    assert g.sweep_scout_violations([{"at": "2026-12-14T19:30Z", "model": "haiku", "calls": 1}]) == []


def test_a_sweep_by_another_model_or_by_many_calls_is_flagged():
    sweeps = [{"at": "2026-12-14T19:30Z", "model": "sonnet", "calls": 1}, {"at": "2026-12-14T19:40Z", "model": "haiku", "calls": 5}]
    assert g.sweep_scout_violations(sweeps) == ["2026-12-14T19:30Z: live-builder sweep not one haiku scout call", "2026-12-14T19:40Z: live-builder sweep not one haiku scout call"]
