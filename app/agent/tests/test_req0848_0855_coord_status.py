import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402
import coord_status  # noqa: E402

DL = "2026-12-13T14:45Z"


def _gate(state):
    return C.state_gates(state, 0)["coord_status"]


def test_must_fail_req0848_has_one_implementation_in_coord_conduct_check():
    assert not hasattr(coord_status, "stalled_dev_violations")
    assert _gate({"stalled_dev": {"dev_commit_times": [], "deadline": DL, "now": "2026-12-13T14:50Z", "dispatch_list": []}}) == []


def test_must_fail_req0855_unmerged_request_without_reason_owner_eta_runs_through_the_entry():
    assert _gate({"merge_requests": [{"id": "docsinfo", "merged": False, "reason": "CI new 8"}]}) == ["docsinfo: due and neither merged nor given a reason with owner and ETA"]


def test_must_keep_req0855_merged_or_fully_reasoned_request_passes():
    assert _gate({"merge_requests": [{"id": "d", "merged": False, "reason": "CI new 8", "owner": "docsfix", "eta": "15:35Z"}, {"id": "e", "merged": True}]}) == []
    assert coord_status.merge_or_reason_violations([]) == []


def test_must_fail_req1017_deadline_merge_check_delegates_to_the_single_coord_status_implementation():
    import coord_conduct_check
    m = {"name": "m", "deadline_passed": True}
    expected = [f"REQ-1017 {v}" for v in coord_status.merge_or_reason_violations([{"id": "m", "merged": False}])]
    assert expected and [v for v in coord_conduct_check.violations({"merges": [m]}) if "REQ-1017" in v] == expected
    assert [v for v in coord_conduct_check.violations({"merges": [dict(m, reason="r", owner="o", eta="e")]}) if "REQ-1017" in v] == []


def test_must_fail_req0839_req0840_an_offline_builder_is_reported_until_closed_and_replaced():
    import coord_conduct_check
    s = {"cap": 1, "backlog": 0, "ready": [], "refill_cron_min": 5, "builders": [{"name": "b1", "state": "offline", "run_id": "r"}]}
    found = coord_conduct_check.violations(s, fleet=True)
    assert any("builder b1 is offline and not closed" in v for v in found)
    s["builders"][0]["state"] = "closed"
    assert not any("offline" in v for v in coord_conduct_check.violations(s, fleet=True))
