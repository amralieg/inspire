import json
import pathlib
import sys

SCRIPTS = pathlib.Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402

T = "2026-12-27T00:00Z"


def run_events(tmp_path, events):
    (tmp_path / "events.jsonl").write_text("".join(json.dumps({**e, "t": T}) + "\n" for e in events))
    return C.gates(tmp_path)["conduct_check"]


def test_must_fail_REQ_1360_1361_1362_1363_1365_1366_rules_run_through_the_entry(tmp_path):
    lines = run_events(tmp_path, [
        {"kind": "run", "id": "r1", "state": "running"},
        {"kind": "builder_done", "id": "b1", "branch": "fix/x"},
        {"kind": "ci_submit", "branch": "fix/y"},
        {"kind": "walk_waiting", "id": "w1", "build_run": "1"},
        {"kind": "walk_pass", "id": "w2"},
        {"kind": "redispatch", "from": "walk445i", "name": "walk445i"}])
    for rid in ("1366", "1362", "1360", "1363", "1365", "1361"):
        assert any(f"REQ-{rid} " in l for l in lines), rid


def test_must_keep_REQ_1360_1366_clean_events_pass(tmp_path):
    assert run_events(tmp_path, [
        {"kind": "run", "id": "r1", "state": "running"}, {"kind": "watcher", "run": "r1"},
        {"kind": "builder_done", "id": "b1", "branch": "fix/x"}, {"kind": "ci_submit", "branch": "fix/x", "baseline": "9"},
        {"kind": "walk_waiting", "id": "w1", "build_run": "1", "app": "a", "row": "REQ-1"},
        {"kind": "walk_pass", "id": "w2"}, {"kind": "ci_clean", "id": "w2"},
        {"kind": "redispatch", "from": "walk445i", "name": "walk445i2"}]) == []
