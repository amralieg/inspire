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


def test_req0863_ci_comparison_without_baseline_or_new_failures_is_reported_by_the_gates(tmp_path):
    (tmp_path / "state.json").write_text('{"ci_compares": [{"run": "r1", "commit": "703fe10e8", "baseline": "0cf32b90e", "new_failures": []}, {"run": "r2", "commit": "a1"}]}')
    lines = C.gates(tmp_path)["coord_conduct_check"]
    assert [l for l in lines if l.startswith("REQ-0863 ")] == ["REQ-0863 CI comparison r2 names no commit, no baseline commit, or no new-failure list"]


def test_req0864_inline_lookup_batch_is_reported_by_the_gates(tmp_path):
    (tmp_path / "state.json").write_text('{"lookups": [{"name": "census", "model": "sonnet"}, {"name": "scan", "model": "haiku"}]}')
    lines = C.gates(tmp_path)["coord_conduct_check"]
    assert [l for l in lines if "REQ-0867" in l] == ["REQ-0867 lookup batch census ran on sonnet, not a Haiku scout"]
