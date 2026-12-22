import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import burn_gate  # noqa: E402

B = [{"name": "a", "cost": 1.0}, {"name": "b", "cost": 4.0}]


def test_over_cap_names_costliest_builder():
    assert burn_gate.pause_pick(16.5, B) == "b"


def test_at_cap_pauses_none():
    assert burn_gate.pause_pick(16.0, B) is None
