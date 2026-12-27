import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

DUE = {"t": "2026-12-14T16:30Z", "kind": "features_due"}


def test_req1002_one_close_by_deadline_flags():
    events = [{"t": "2026-12-14T16:00Z", "kind": "feature_close", "id": "a"}, {"t": "2026-12-14T16:40Z", "kind": "feature_close", "id": "b"}, DUE]
    assert C.violations(events, features_unclosed=None) == ["REQ-1002 1 of 2 features closed by 2026-12-14T16:30Z and no reason recorded"]


def test_req1002_two_closes_or_reason_pass():
    closes = [{"t": "2026-12-14T16:00Z", "kind": "feature_close", "id": "a"}, {"t": "2026-12-14T16:10Z", "kind": "feature_close", "id": "b"}]
    assert C.violations(closes + [DUE], features_unclosed=None) == []
    assert C.violations([dict(DUE, reason="walk blocked")], features_unclosed=None) == []


def test_req1005_required_gate_not_run_flags():
    events = [{"t": "2026-12-14T16:00Z", "kind": "gate_required", "id": "opus800"}, {"t": "2026-12-14T16:00Z", "kind": "gate_required", "id": "walk"}, {"t": "2026-12-14T16:05Z", "kind": "gate_run", "id": "walk"}]
    assert C.violations(events, gate_unrun=None) == ["REQ-1005 required gate opus800 was not run"]


def test_req1002_1005_run_through_the_gate_entry(tmp_path):
    ev = [DUE, {"t": "2026-12-14T16:00Z", "kind": "gate_required", "id": "opus800"}]
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(e) for e in ev))
    lines = C.gates(tmp_path)["conduct_check"]
    assert any(l.startswith("REQ-1002 ") for l in lines) and any(l.startswith("REQ-1005 ") for l in lines)


def test_req1006_clean_ci_branch_not_merged_flags_and_merge_clears():
    ci = {"t": "2026-12-14T13:05Z", "kind": "ci_clean", "id": "upg8"}
    assert C.violations([ci], merge_ci=True) == ["upg8: CI clean at 2026-12-14T13:05Z and not merged"]
    assert C.violations([ci, {"t": "2026-12-14T13:07Z", "kind": "merge", "id": "upg8"}], merge_ci=True) == []
