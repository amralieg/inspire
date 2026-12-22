import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_an_eta_sent_in_time_as_a_time_or_as_unknown_with_its_missing_input_passes():
    assert g.eta_violations("2026-12-14T23:45Z", "2026-12-15T00:00Z", {"at": "2026-12-16T12:00Z"}) == []
    assert g.eta_violations("2026-12-14T23:45Z", "2026-12-15T00:00Z", {"unknown": True, "missing_input": "walk of REQ-5"}) == []


def test_a_late_or_missing_eta_and_a_bare_unknown_are_flagged():
    assert g.eta_violations("2026-12-15T00:10Z", "2026-12-15T00:00Z", {"at": "x"}) == ["no committed RC ETA sent by 2026-12-15T00:00Z"]
    assert g.eta_violations(None, "2026-12-15T00:00Z", {}) == ["no committed RC ETA sent by 2026-12-15T00:00Z"]
    assert g.eta_violations("2026-12-14T23:45Z", "2026-12-15T00:00Z", {"unknown": True}) == ["ETA is neither a time nor unknown with its missing input"]
