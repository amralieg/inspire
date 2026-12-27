import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402
import coord_status  # noqa: E402

DL = "2026-12-13T14:45Z"


def _gate(state):
    return C.state_gates(state, 0)["coord_status"]


def test_must_fail_req0848_stalled_dev_without_a_dispatch_list_with_deadlines_runs_through_the_entry():
    stalled = {"dev_commit_times": [], "deadline": DL, "now": "2026-12-13T14:50Z"}
    assert _gate({"stalled_dev": dict(stalled, dispatch_list=[])}) == [f"dev has no new commit by {DL} and no dispatch list was sent"]
    assert _gate({"stalled_dev": dict(stalled, dispatch_list=[{"id": "a"}])}) == ["dispatch a: no deadline"]


def test_must_keep_req0848_commit_by_deadline_or_dispatch_with_deadlines_passes():
    ok = {"deadline": DL, "now": "2026-12-13T14:50Z"}
    assert _gate({"stalled_dev": dict(ok, dev_commit_times=["2026-12-13T14:30Z"], dispatch_list=[])}) == []
    assert _gate({"stalled_dev": dict(ok, dev_commit_times=[], dispatch_list=[{"id": "a", "deadline": "2026-12-13T16:00Z"}])}) == []
    assert _gate({"stalled_dev": dict(ok, now="2026-12-13T14:40Z", dev_commit_times=[], dispatch_list=[])}) == []


def test_must_fail_req0855_unmerged_request_without_reason_owner_eta_runs_through_the_entry():
    assert _gate({"merge_requests": [{"id": "docsinfo", "merged": False, "reason": "CI new 8"}]}) == ["docsinfo: due and neither merged nor given a reason with owner and ETA"]


def test_must_keep_req0855_merged_or_fully_reasoned_request_passes():
    assert _gate({"merge_requests": [{"id": "d", "merged": False, "reason": "CI new 8", "owner": "docsfix", "eta": "15:35Z"}, {"id": "e", "merged": True}]}) == []
    assert coord_status.merge_or_reason_violations([]) == []
