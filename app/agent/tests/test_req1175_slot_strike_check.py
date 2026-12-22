import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import slot_strike_check  # noqa: E402


def test_short_slots_idle_session_and_missing_proof_flagged_and_clean_kept():
    live = [{"name": f"s{i}", "idle_min": 1} for i in range(14)]
    assert slot_strike_check.strikes({"sessions": live, "w03_pass_run": "r"}) == []
    short = [dict(live[0], idle_min=21)] + live[1:8]
    assert slot_strike_check.strikes({"sessions": short}) == ["8 of 14 live", "s0: idle 21 min, close it", "no W03 PASS run id posted"]
