import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import conduct_check as C


def lines(tmp_path, state, req):
    (tmp_path / "state.json").write_text(json.dumps(state))
    return [v for v in C.gates(tmp_path)["coord_conduct_check"] if req in v]


def test_REQ_1054_REQ_1062_deadline_needs_a_feature_done(tmp_path):
    assert lines(tmp_path, {"feature_deadlines": [{"at": "19:30Z", "passed": True, "features_done": 0}]}, "REQ-1054")
    assert not lines(tmp_path, {"feature_deadlines": [{"at": "19:30Z", "passed": True, "features_done": 1}]}, "REQ-1054")
    assert not lines(tmp_path, {"feature_deadlines": [{"at": "19:30Z", "passed": False, "features_done": 0}]}, "REQ-1054")


def test_REQ_1059_quoted_sha_is_the_ls_remote_sha(tmp_path):
    m = {"name": "m", "merged": True, "ls_remote": "abc1234ff"}
    assert lines(tmp_path, {"merges": [dict(m, quoted_sha="deadbee", opus_review=True, ci="green")]}, "REQ-1059")
    assert not lines(tmp_path, {"merges": [dict(m, quoted_sha="abc1234", opus_review=True, ci="green")]}, "REQ-1059")


def test_REQ_1060_red_merge_decision(tmp_path):
    assert lines(tmp_path, {"red_merges": [{"name": "x", "dev_red": True}]}, "REQ-1060")
    assert not lines(tmp_path, {"red_merges": [{"name": "x", "dev_red": True, "merged_under": "REQ-1011"}]}, "REQ-1060")
    assert lines(tmp_path, {"red_merges": [{"name": "x", "dev_red": False}]}, "REQ-1060")
    assert not lines(tmp_path, {"red_merges": [{"name": "x", "dev_red": False, "quoted_failure": "frontend_37"}]}, "REQ-1060")


def test_REQ_1061_failed_runs_classified_and_infra_compares_moved(tmp_path):
    assert lines(tmp_path, {"failed_runs": [{"name": "r"}]}, "REQ-1061")
    assert lines(tmp_path, {"failed_runs": [{"name": "r", "kind": "infra"}]}, "REQ-1061")
    assert not lines(tmp_path, {"failed_runs": [{"name": "r", "kind": "infra", "compares_moved": True}]}, "REQ-1061")
    assert not lines(tmp_path, {"failed_runs": [{"name": "r", "kind": "test"}]}, "REQ-1061")


def test_REQ_1063_beat_and_added_builder(tmp_path):
    ok = {"id": "a", "model": "sonnet", "kind": "feature"}
    assert lines(tmp_path, {"beat_due": True}, "REQ-1063")
    assert not lines(tmp_path, {"beat_due": True, "beat_sent": True, "added_builders": [ok]}, "REQ-1063")
    assert lines(tmp_path, {"added_builders": [ok, dict(ok, id="b")]}, "REQ-1063")
    assert lines(tmp_path, {"added_builders": [dict(ok, model="opus")]}, "REQ-1063")
    assert lines(tmp_path, {"added_builders": [dict(ok, kind="issue")]}, "REQ-1063")


def test_REQ_1057_REQ_1058_REQ_1065_sweep_must_act_and_never_pause_on_haiku(tmp_path):
    assert lines(tmp_path, {"sweep_builders": [{"name": "b", "state": "blocked"}]}, "REQ-0987")
    assert lines(tmp_path, {"crons": [{"name": "SELFWAKE", "paused": True}]}, "REQ-0988")
    assert lines(tmp_path, {"sweep": {"model": "sonnet"}}, "REQ-0989")
    assert not lines(tmp_path, {"sweep": {"model": "haiku"}, "sweep_builders": [{"name": "b", "state": "done", "acted": True}]}, "REQ-00")
