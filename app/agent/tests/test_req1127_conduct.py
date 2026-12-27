import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C


def test_stall_unhandled_flags_each_gap():
    events = [{"t": "2026-12-15T00:40Z", "kind": "internal_error", "id": "r"}, {"t": "2026-12-15T00:40Z", "kind": "stalled", "id": "s"}]
    assert C.violations(events, stall_unhandled=True) == ["r: INTERNAL_ERROR not resubmitted", "s: stalled, not archived", "watcher not live"]


def test_stall_unhandled_clean_when_handled():
    events = [{"t": "2026-12-15T00:40Z", "kind": "internal_error", "id": "r"}, {"t": "2026-12-15T00:41Z", "kind": "resubmit", "id": "r"},
              {"t": "2026-12-15T00:40Z", "kind": "stalled", "id": "s"}, {"t": "2026-12-15T00:42Z", "kind": "archive", "id": "s"}, {"t": "2026-12-15T00:43Z", "kind": "watcher", "id": "w"}]
    assert C.violations(events, stall_unhandled=True) == []


def test_req0983_walk_past_its_hard_deadline_is_flagged():
    due = [("walk", "REQ-800", "2026-12-14T15:15Z")]
    assert C.violations([{"t": "2026-12-14T15:20Z", "kind": "walk", "id": "REQ-800"}], due) == ["walk REQ-800 not done by 2026-12-14T15:15Z"]
    assert C.violations([{"t": "2026-12-14T15:10Z", "kind": "walk", "id": "REQ-800"}], due) == []


def test_req0967_merge_without_reinstall_and_rewalk_is_flagged():
    events = [{"t": "2026-12-14T13:30Z", "kind": "merge", "id": "dev"}, {"t": "2026-12-14T13:40Z", "kind": "install", "id": "REQ-800"}, {"t": "2026-12-14T13:50Z", "kind": "walk", "id": "REQ-800"}]
    assert C.violations(events, rewalk=["REQ-800", "REQ-UPG-01"]) == ["REQ-UPG-01: no install after the merge at 2026-12-14T13:30Z", "REQ-UPG-01: no walk after the merge at 2026-12-14T13:30Z"]
    assert C.violations(events, rewalk=["REQ-800"]) == []


def test_req0891_clean_ci_not_merged_is_flagged():
    ci = {"t": "2026-12-14T13:05Z", "kind": "ci_clean", "id": "docsinfo"}
    assert C.violations([ci], merge_ci=True) == ["docsinfo: CI clean at 2026-12-14T13:05Z and not merged"]
    assert C.violations([ci, {"t": "2026-12-14T13:10Z", "kind": "merge", "id": "docsinfo"}], merge_ci=True) == []


def test_req0983_walks_all_on_one_profile_are_flagged_through_the_entry(tmp_path):
    ev = [{"t": "2026-12-14T15:00Z", "kind": "walk_dispatch", "id": "REQ-800", "profile": "my-aws"}, {"t": "2026-12-14T15:01Z", "kind": "walk_dispatch", "id": "REQ-800", "profile": "my-aws"}]
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(e) for e in ev))
    assert [v for v in C.event_gate(tmp_path) if v.startswith("REQ-800")] == ["REQ-800: 2 walks all on my-aws, split them across two my-* profiles"]
    ev[1]["profile"] = "my-uae"
    (tmp_path / "events.jsonl").write_text("\n".join(json.dumps(e) for e in ev))
    assert [v for v in C.event_gate(tmp_path) if v.startswith("REQ-800")] == []


def test_req0863_ci_comparison_without_baseline_or_new_failures_is_reported_by_the_gates(tmp_path):
    (tmp_path / "state.json").write_text('{"ci_compares": [{"run": "r1", "commit": "703fe10e8", "baseline": "0cf32b90e", "new_failures": []}, {"run": "r2", "commit": "a1"}]}')
    lines = C.gates(tmp_path)["coord_conduct_check"]
    assert [l for l in lines if l.startswith("REQ-0863 ")] == ["REQ-0863 CI comparison r2 names no commit, no baseline commit, or no new-failure list"]


def test_req0868_untagged_opus_builder_is_reported_by_the_gates(tmp_path):
    (tmp_path / "state.json").write_text('{"builders": [{"name": "b1", "state": "closed", "model": "opus", "opus_task": "gate-failed-twice"}, {"name": "b2", "state": "closed", "model": "opus"}, {"name": "b3", "state": "closed", "model": "sonnet"}]}')
    lines = C.gates(tmp_path)["coord_conduct_check"]
    assert [l for l in lines if l.startswith("REQ-0868 ")] == ["REQ-0868 builder b2 is on Opus with no permitted task tag (None)"]
