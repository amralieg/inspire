import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_verified_features_on_dev_closed_and_all_slots_filled_pass():
    feats = [{"id": "REQ-1", "verified": True, "on_dev": True, "state": "DONE", "closed": True}, {"id": "REQ-2", "verified": False}]
    assert g.verified_on_dev_violations(feats, 14, 14, "2026-12-14T22:15Z", "2026-12-14T22:16Z") == []
    assert g.verified_on_dev_violations([{"id": "REQ-3", "verified": True}], 3, 14, "2026-12-14T22:15Z", "2026-12-14T22:00Z") == []


def test_a_verified_feature_off_dev_a_done_builder_left_open_and_a_free_slot_are_flagged_after_the_deadline():
    feats = [{"id": "REQ-1", "verified": True, "on_dev": False, "state": "DONE", "closed": False}]
    assert g.verified_on_dev_violations(feats, 12, 14, "2026-12-14T22:15Z", "2026-12-14T22:20Z") == [
        "REQ-1: verified but not on dev by 2026-12-14T22:15Z", "REQ-1: DONE and not closed", "12 of 14 slots filled"]
