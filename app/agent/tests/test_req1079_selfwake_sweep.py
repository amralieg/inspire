import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import selfwake_sweep  # noqa: E402


def test_non_scout_sweep_or_pause_flagged_and_scout_sweep_kept():
    ok = {"agent": "scout", "model": "haiku", "actions": [{"builder": "a", "kind": "merge"}]}
    assert selfwake_sweep.bad_sweep(ok) == []
    bad = {"agent": "builder", "model": "sonnet", "actions": [{"builder": "b", "kind": "pause"}]}
    assert selfwake_sweep.bad_sweep(bad) == ["sweep was not one Haiku scout call", "b: paused"]
