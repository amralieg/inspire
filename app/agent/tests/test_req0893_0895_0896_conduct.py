import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C


def test_req0893_state_time_more_than_a_minute_off_utc_is_flagged():
    events = [{"t": "2026-12-14T00:29Z", "kind": "stamp", "utc": "2026-12-14T00:13Z"}, {"t": "2026-12-14T00:30Z", "kind": "stamp", "utc": "2026-12-14T00:30Z"}]
    assert C.violations(events, clock_skew=None) == ["2026-12-14T00:29Z: stamped 16 min off UTC 2026-12-14T00:13Z"]


def test_req0895_merge_by_deadline_and_ci_clean_without_merge():
    late = [{"t": "2026-12-14T01:40Z", "kind": "merge", "id": "c70m1"}, {"t": "2026-12-14T01:00Z", "kind": "ci_clean", "id": "c70m2"}]
    assert C.violations(late, [("merge", "c70m1", "2026-12-14T01:30Z")], merge_ci=True) == ["merge c70m1 not done by 2026-12-14T01:30Z", "c70m2: CI clean at 2026-12-14T01:00Z and not merged"]
    assert C.violations(late[:1], [("merge", "c70m1", "2026-12-14T01:45Z")], merge_ci=True) == []


def test_req0896_three_dev_closes_with_id_and_sha_by_the_deadline():
    e = lambda t, i, sha: {"t": t, "kind": "dev_close", "id": i, "sha": sha}
    spec = (3, "2026-12-14T02:30Z")
    short = [e("2026-12-14T01:00Z", "REQ-1", "a1"), e("2026-12-14T02:40Z", "REQ-2", "b2"), e("2026-12-14T02:00Z", "REQ-3", "")]
    assert C.violations(short, closes_by_deadline=spec) == ["REQ-3: dev close with no sha", "2 of 3 features closed on dev by 2026-12-14T02:30Z"]
    assert C.violations([e("2026-12-14T01:00Z", f"REQ-{n}", f"s{n}") for n in range(3)], closes_by_deadline=spec) == []


def test_req0893_req0896_run_through_the_gate_entry(tmp_path):
    (tmp_path / "events.jsonl").write_text(json.dumps({"t": "2026-12-14T00:29Z", "kind": "stamp", "utc": "2026-12-14T00:13Z"}) + "\n")
    (tmp_path / "conduct.json").write_text(json.dumps({"check": {"closes_by_deadline": [3, "2026-12-14T02:30Z"]}}))
    out = C.gates(tmp_path)["conduct_check"]
    assert any("off UTC" in l for l in out) and any("0 of 3" in l for l in out)


def test_req0893_req0896_producers_write_what_the_gates_read(tmp_path):
    assert C.main(["c", "emit", str(tmp_path), "stamp", "at=2026-12-14T00:29Z"]) == 0
    assert C.main(["c", "require", str(tmp_path), "closes_by_deadline", '[1, "2099-01-01T00:00Z"]']) == 0
    C.emit(tmp_path, "stamp", {"at": "2026-12-14T00:29Z"}, now=C.datetime(2026, 12, 14, 0, 13))
    C.emit(tmp_path, "dev_close", {"id": "REQ-1", "sha": "abc"}, now=C.datetime(2026, 12, 14, 1, 0))
    out = C.gates(tmp_path)["conduct_check"]
    assert any("stamped 16 min off UTC" in l for l in out) and not any("features closed" in l for l in out)
