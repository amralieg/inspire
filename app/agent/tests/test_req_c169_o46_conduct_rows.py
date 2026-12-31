import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import conduct_check as C

SHA = "a" * 40
CANDS = [{"name": "a", "minutes_to_done": 30}, {"name": "b", "minutes_to_done": 5}]


def lines(tmp_path, state):
    (tmp_path / "state.json").write_text(json.dumps(state))
    return C.gates(tmp_path)["coord_conduct_check"]


def has(found, req):
    return any(l.startswith(req + " ") for l in found)


def test_must_fail_REQ_1014_burn_cap_refill_choice_and_ceiling_run_through_the_entry(tmp_path):
    bad = {"burn_cap": 16, "burn_per_hour": 16.5, "max_builders": 6, "refill": {"picked": "a", "candidates": CANDS, "live_before": 6}}
    found = lines(tmp_path, bad)
    assert sum(l.startswith("REQ-1014 ") for l in found) == 3
    assert not has(lines(tmp_path, {"burn_cap": 16, "burn_per_hour": 15, "max_builders": 6, "refill": {"picked": "b", "candidates": CANDS, "live_before": 5}}), "REQ-1014")


def test_must_fail_REQ_1019_required_done_row_runs_through_the_entry(tmp_path):
    assert has(lines(tmp_path, {"required_done_rows": ["REQ-812"], "ledger_states": {"REQ-812": "OPEN"}}), "REQ-1019")
    assert not has(lines(tmp_path, {"required_done_rows": ["REQ-812"], "ledger_states": {"REQ-812": "DONE"}}), "REQ-1019")


def test_must_fail_REQ_1045_feature_done_deadline_runs_through_the_entry(tmp_path):
    assert has(lines(tmp_path, {"feature_done_deadline": {"passed": True, "done": 0, "required": 1}}), "REQ-1045")
    assert not has(lines(tmp_path, {"feature_done_deadline": {"passed": True, "done": 1, "required": 1}}), "REQ-1045")


def test_must_fail_REQ_1047_beat_and_halted_builder_run_through_the_entry(tmp_path):
    assert has(lines(tmp_path, {"beat": {"due_passed": True, "sent": False}}), "REQ-1047")
    assert has(lines(tmp_path, {"builders": [{"name": "w", "state": "stopped"}]}), "REQ-1047")
    assert not has(lines(tmp_path, {"beat": {"due_passed": True, "sent": True}}), "REQ-1047")


def test_must_fail_REQ_1053_clean_merge_with_remote_sha_runs_through_the_entry(tmp_path):
    assert has(lines(tmp_path, {"merge_deadline": {"passed": True, "clean_merges": [{"sha": "abc", "ls_remote": True}]}}), "REQ-1053")
    assert not has(lines(tmp_path, {"merge_deadline": {"passed": True, "clean_merges": [{"sha": SHA, "ls_remote": True}]}}), "REQ-1053")


def test_must_fail_REQ_1016_REQ_1025_sweep_acts_and_selfwake_never_pauses_through_the_entry(tmp_path):
    found = lines(tmp_path, {"sweep_builders": [{"name": "b", "state": "blocked"}], "crons": [{"name": "SELFWAKE", "paused": True}]})
    assert has(found, "REQ-0987") and has(found, "REQ-0988")
    assert not has(lines(tmp_path, {"sweep_builders": [{"name": "b", "state": "blocked", "acted": True}], "crons": [{"name": "SELFWAKE"}]}), "REQ-0987")


def test_must_fail_REQ_1044_merge_or_quoted_red_runs_through_the_entry(tmp_path):
    assert has(lines(tmp_path, {"merges": [{"name": "m", "deadline_passed": True}]}), "REQ-1017")
    assert not has(lines(tmp_path, {"merges": [{"name": "m", "deadline_passed": True, "red_quoted": True}]}), "REQ-1017")


def test_req0931_milestone_writer_and_gate_use_the_clock(tmp_path):
    C.milestone(tmp_path, "M4", 100.0)
    C.milestone(tmp_path, "M5", 100.0, done=True)
    assert [m["name"] for m in json.loads((tmp_path / "state.json").read_text())["milestones"]] == ["M4", "M5"]
    assert any("REQ-0931 milestone M4" in v for v in C.gates(tmp_path, now=200)["coord_conduct_check"])
    assert not any("REQ-0931" in v for v in C.gates(tmp_path, now=50)["coord_conduct_check"])
    C.milestone(tmp_path, "M4", 100.0, done=True)
    assert not any("REQ-0931" in v for v in C.gates(tmp_path, now=200)["coord_conduct_check"])


def test_must_fail_REQ_1448_1449_1450_the_state_writer_produces_hour_takeover_and_cap_reply(tmp_path):
    (tmp_path / "state.json").write_text(json.dumps({"backlog": 0, "coordinator": True}))
    before = C.gates(tmp_path)["coord_conduct_check"]
    assert {"REQ-1448 state has no hour", "REQ-1449 state has no takeover", "REQ-1450 state has no cap_reply"} <= set(before)
    C.main(["conduct_check.py", "state", str(tmp_path), "hour", json.dumps({"elapsed": 3600, "dev_merges": 1, "serverless_runs": 2})])
    C.main(["conduct_check.py", "state", str(tmp_path), "takeover", json.dumps({"heartbeat_live": True, "builders_visible": True})])
    C.main(["conduct_check.py", "state", str(tmp_path), "cap_reply", json.dumps({"titles": ["a"], "merge_planned": True, "rc_eta": "x", "slot_cap": 1})])
    after = C.gates(tmp_path)["coord_conduct_check"]
    assert not any(l.startswith(("REQ-1448", "REQ-1449", "REQ-1450")) for l in after)
    assert json.loads((tmp_path / "state.json").read_text())["backlog"] == 0
    try:
        C.set_field(tmp_path, "builders", {})
        raise AssertionError("an unknown field must be refused")
    except ValueError:
        pass


def test_req0822_commitment_writer_feeds_the_gate(tmp_path):
    C.commitment(tmp_path, "mvpwait", 100.0)
    C.commitment(tmp_path, "wgen3", 100.0, run_id="r1")
    assert [c["id"] for c in json.loads((tmp_path / "state.json").read_text())["commitments"]] == ["mvpwait", "wgen3"]
    got = C.gates(tmp_path, now=200)["governance_ops_check"]
    assert any("REQ-0822 mvpwait" in v for v in got) and not any("REQ-0822 wgen3" in v for v in got)
    assert not any("REQ-0822" in v for v in C.gates(tmp_path, now=50)["governance_ops_check"])
    C.commitment(tmp_path, "mvpwait", 100.0, closed=True)
    assert not any("REQ-0822" in v for v in C.gates(tmp_path, now=200)["governance_ops_check"])
