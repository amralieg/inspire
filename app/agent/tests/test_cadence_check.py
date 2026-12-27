import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C  # noqa: E402

FIXTURE = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "test" / "conduct_fixture"


def beats(*times, kind="beat"):
    return [{"t": f"2026-12-14T{t}Z", "kind": kind} for t in times]


def test_must_fail_REQ_0890_a_beat_gap_over_30_minutes_is_flagged():
    assert C.beat_gaps(beats("00:00", "00:30"), None) == []
    assert len(C.beat_gaps(beats("00:00", "00:31"), None)) == 1


def test_must_fail_REQ_0899_REQ_0900_REQ_0906_a_selfwake_gap_over_10_minutes_is_flagged():
    assert C.selfwake_gaps(beats("01:00", "01:10", kind="selfwake"), None) == []
    assert len(C.selfwake_gaps(beats("01:00", "01:11", kind="selfwake"), None)) == 1


def test_must_fail_REQ_0889_a_failure_without_fix_or_a_rerun_without_fix_is_flagged():
    ok = [{"t": "2026-12-14T00:00Z", "kind": "failure", "id": "a", "fix_commit": "abc"}, {"t": "2026-12-14T00:01Z", "kind": "failure", "id": "b", "defect_id": "D-1"}]
    assert C.failure_triage(ok, None) == []
    assert len(C.failure_triage([{"t": "2026-12-14T00:00Z", "kind": "failure", "id": "c"}], None)) == 1
    assert len(C.failure_triage([{"t": "2026-12-14T00:00Z", "kind": "rerun", "id": "d"}], None)) == 1


def test_must_fail_REQ_0892_REQ_0894_a_stalled_builder_is_resumed_and_no_action_pauses_or_stops():
    import builder_sweep as B
    assert B.action({"id": "b", "state": "running", "started": 0, "last_push": 0}, 10_000) == "resume"
    assert not set(B.ACTIONS.values()) & {"pause", "stop"}


def test_must_fail_REQ_0901_REQ_0910_four_builders_floor_and_green_lane_merge_run_through_the_entry():
    found = C.event_gate(FIXTURE)
    assert any("builders live with" in v and "want 4" in v for v in found)
    assert any("CI clean" in v and "not merged" in v for v in found)


def test_must_fail_REQ_0889_REQ_0890_REQ_0899_the_gap_and_triage_checks_run_through_the_entry():
    found = C.event_gate(FIXTURE)
    assert any(v.startswith("beat missed") for v in found) and any(v.startswith("SELFWAKE sweep missed") for v in found)
    assert any("failure has no fix" in v for v in found) and any("rerun without a fix" in v for v in found)
