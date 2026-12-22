import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_open_rows_inside_the_deadline_pass():
    rows = [{"id": "a", "state": "BUILDING", "eta": "2026-12-30T12:00Z"}, {"id": "b", "state": "DONE"}]
    assert g.finish_by_violations(rows, "2026-12-31T23:59Z", "2026-12-20T00:00Z") == []


def test_no_eta_a_late_eta_and_open_past_the_deadline_are_each_flagged():
    rows = [{"id": "a", "state": "OPEN"}, {"id": "b", "state": "OPEN", "eta": "2027-01-02T00:00Z"}, {"id": "c", "state": "DEV", "eta": "2026-12-30T00:00Z"}]
    assert [p.split(":")[0] for p in g.finish_by_violations(rows, "2026-12-31T23:59Z", "2026-12-20T00:00Z")] == ["a", "b"]
    assert g.finish_by_violations(rows[2:], "2026-12-31T23:59Z", "2027-01-01T00:00Z") == ["c: still open past 2026-12-31T23:59Z"]
