import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import slot_fill_check  # noqa: E402


def test_unfilled_slots_or_missing_eta_flagged_and_complete_kept():
    d = {"starts": ["23:46", "23:49", "23:55"], "need": 3, "deadline": "23:50", "eta_posted": True}
    assert slot_fill_check.fill_shortfall(d) == ["1 of 3 slots not filled by 23:50"]
    assert slot_fill_check.fill_shortfall(dict(d, starts=["23:46", "23:47", "23:48"], eta_posted=False)) == ["committed RC ETA not posted"]
    assert slot_fill_check.fill_shortfall(dict(d, starts=["23:46", "23:47", "23:48"])) == []
