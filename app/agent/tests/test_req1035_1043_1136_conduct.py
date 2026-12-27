import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C


def test_req1035_feature_done_after_deadline_flagged():
    events = [{"t": "2026-12-14T18:40Z", "kind": "feature_done", "id": "REQ-1"}]
    assert C.violations(events, [("feature_done", "REQ-1", "2026-12-14T18:30Z")]) == ["feature_done REQ-1 not done by 2026-12-14T18:30Z"]


def test_req1035_feature_done_in_time_passes():
    events = [{"t": "2026-12-14T18:20Z", "kind": "feature_done", "id": "REQ-1"}]
    assert C.violations(events, [("feature_done", "REQ-1", "2026-12-14T18:30Z")]) == []


def test_req1043_compare_dispatch_missing_flagged():
    assert C.violations([], [("compare_dispatch", "scratch", "2026-12-14T18:40Z")]) == ["compare_dispatch scratch not done by 2026-12-14T18:40Z"]


def test_req1043_compare_dispatch_in_time_passes():
    events = [{"t": "2026-12-14T18:35Z", "kind": "compare_dispatch", "id": "scratch"}]
    assert C.violations(events, [("compare_dispatch", "scratch", "2026-12-14T18:40Z")]) == []


def test_req1136_create_under_spend_guard_flagged_via_gate_config():
    events = [{"t": "2026-12-15T00:53Z", "kind": "spend_guard", "until": "2026-12-15T01:00Z"}, {"t": "2026-12-15T00:55Z", "kind": "create"}]
    assert C.violations(events, spend_guard_breach=True) == ["2026-12-15T00:55Z: builder created under spend guard"]
    assert C.arg_free("spend_guard_breach")


def test_req1136_create_after_guard_passes():
    events = [{"t": "2026-12-15T00:53Z", "kind": "spend_guard", "until": "2026-12-15T01:00Z"}, {"t": "2026-12-15T01:01Z", "kind": "create"}]
    assert C.violations(events, spend_guard_breach=True) == []
