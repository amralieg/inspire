import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_commitment_with_a_run_id_or_closed_or_not_yet_due_passes():
    items = [{"id": "wgen3", "due": "2026-12-13T03:52Z", "run_id": "r1"}, {"id": "mvpwait", "due": "2026-12-13T03:52Z", "closed": True},
             {"id": "row", "due": "2026-12-13T04:22Z"}]
    assert g.deadline_violations(items, "2026-12-13T04:00Z") == []


def test_a_commitment_past_its_time_with_no_run_id_and_not_closed_is_flagged():
    items = [{"id": "wadp3", "due": "2026-12-13T03:52Z"}, {"id": "row", "due": "2026-12-13T04:22Z"}]
    assert g.deadline_violations(items, "2026-12-13T04:30Z") == [
        "wadp3: due 2026-12-13T03:52Z, no live run id and not closed", "row: due 2026-12-13T04:22Z, no live run id and not closed"]
