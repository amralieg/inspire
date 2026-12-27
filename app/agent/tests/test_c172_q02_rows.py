import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts"))
import conduct_check as C


def lines(tmp_path, state):
    (tmp_path / "state.json").write_text(json.dumps(state))
    return C.gates(tmp_path)["coord_conduct_check"]


def has(out, tag):
    return any(tag in l for l in out)


def test_req0834_builder_on_a_paused_project_is_flagged(tmp_path):
    s = {"paused_projects": ["semunity"], "builders": [{"name": "s1", "state": "running", "run_id": "r", "project": "semunity"}]}
    assert has(lines(tmp_path, s), "REQ-0834")
    s["builders"][0]["project"] = "inspire"
    assert not has(lines(tmp_path, s), "REQ-0834")


def test_req0839_req0840_offline_builder_must_be_closed_and_replaced(tmp_path):
    def sweep(host_up):
        (tmp_path / "state.json").write_text(json.dumps({"builders": [{"id": "o1", "state": "running", "started": 0, "last_push": 0, "host_up": host_up}]}))
        return C.gates(tmp_path)["builder_sweep"]
    assert any(l.endswith(", replace") for l in sweep(False))
    assert not any(l.endswith(", replace") for l in sweep(True))


def test_req0881_full_pause_starts_nothing_and_needs_an_ack(tmp_path):
    s = {"pause": True, "pause_ack": "final state", "builders": [{"name": "n", "state": "closed", "started_after_pause": True}], "pause_runs": [{"id": "r9", "started_after_pause": True}]}
    out = lines(tmp_path, s)
    assert sum("REQ-0881" in l for l in out) == 2
    assert has(lines(tmp_path, {"pause": True}), "REQ-0881 the full pause has no ack")
    assert not has(lines(tmp_path, {"pause": True, "pause_ack": "x"}), "REQ-0881")


def test_req0913_warehouse_grant_must_be_the_wanted_level(tmp_path):
    g = {"warehouse": "wh", "principal": "app-sp", "level": "CAN_USE", "wanted": "CAN_MANAGE"}
    assert has(lines(tmp_path, {"warehouse_grants": [g]}), "REQ-0913")
    assert not has(lines(tmp_path, {"warehouse_grants": [{**g, "level": "CAN_MANAGE"}]}), "REQ-0913")


def test_req0916_selfwake_never_pauses_or_stops_work(tmp_path):
    sw = {"t": "2026-12-14T04:19:00Z", "kind": "selfwake", "agent": "scout"}
    (tmp_path / "events.jsonl").write_text(json.dumps({**sw, "action": "pause"}))
    assert any("SELFWAKE tick" in l for l in C.gates(tmp_path)["conduct_check"])
    (tmp_path / "events.jsonl").write_text(json.dumps({**sw, "action": "sweep"}))
    assert not any("SELFWAKE tick" in l for l in C.gates(tmp_path)["conduct_check"])


def test_req0922_req425_walk_runs_on_the_scratch_workspace(tmp_path):
    assert has(lines(tmp_path, {"walk_workspaces": [{"row": "REQ-425", "workspace": "logfood"}]}), "REQ-0922")
    assert not has(lines(tmp_path, {"walk_workspaces": [{"row": "REQ-425", "workspace": "scratch"}]}), "REQ-0922")


def test_d29_req506_walk_is_a_fresh_install_with_a_build_hash(tmp_path):
    bad = {"walk_done": [{"name": "w506", "row": "REQ-506", "build": "latest", "on_dev": True}]}
    out = lines(tmp_path, bad)
    assert has(out, "D-29 walk w506 build latest") and has(out, "D-29 walk w506 of REQ-506")
    good = {"walk_done": [{"name": "w506", "row": "REQ-506", "build": "dc1836acb", "on_dev": True, "fresh_install": True, "build_mvp_ran": True}]}
    assert not has(lines(tmp_path, good), "D-29")


def test_req1154_slot_fill_names_the_row_and_refills(tmp_path):
    s = {"cap": 14, "backlog": 5, "ready": [], "ready_min": 0, "refill_cron_min": 5, "builders": [{"name": f"b{i}", "state": "running", "run_id": "r"} for i in range(11)]}
    assert has(lines(tmp_path, s), "REQ-1154 11 of 14 builder slots")


def test_req1190_cleanup_posts_before_and_after_counts_on_all_four_profiles(tmp_path):
    c = {"profiles": {p: {"before": 5, "after": 1} for p in ("my-uae", "my-gcp", "my-adp")}}
    assert has(lines(tmp_path, {"cleanup": c}), "REQ-1190 cleanup posts no before and after counts for my-aws")
    c["profiles"]["my-aws"] = {"before": 2, "after": 3}
    assert has(lines(tmp_path, {"cleanup": c}), "REQ-1190 cleanup left my-aws")
    c["profiles"]["my-aws"] = {"before": 2, "after": 0}
    assert not has(lines(tmp_path, {"cleanup": c}), "REQ-1190")


def test_req1191_gates_fail_for_a_brief_without_the_cleanup_rule(tmp_path):
    s = {"builders": [{"id": "b2", "state": "closed", "brief": "goal only"}]}
    (tmp_path / "state.json").write_text(json.dumps(s))
    assert "REQ-1191 brief missing rule: b2" in C.gates(tmp_path)["builder_sweep"]
    s["builders"][0]["brief"] = "goal. delete what you created before you report DONE"
    (tmp_path / "state.json").write_text(json.dumps(s))
    assert not any("REQ-1191" in l for l in C.gates(tmp_path)["builder_sweep"])


def test_req1210_slots_go_to_feature_and_high_rows(tmp_path):
    s = {"feature_high_waiting": 3, "builders": [{"name": "l", "state": "running", "run_id": "r", "kind": "low"}]}
    assert has(lines(tmp_path, s), "REQ-1210")
    s["builders"][0]["kind"] = "feature"
    assert not has(lines(tmp_path, s), "REQ-1210")


def test_req1199_a_bearer_401_relay_needs_a_signed_in_browser_walk():
    import walk_policy
    assert any("signed-in browser" in r for r in walk_policy.blocked_reasons("GET /workspaces 401 Unauthorized"))
    assert walk_policy.blocked_reasons("GET /workspaces 200") == []


def test_req1267_seed_schema_refusal_is_redispatched_through_discover_on_samples(tmp_path):
    r = {"name": "fix800d", "status": "blocked", "cause": "seed schema refused", "relayed_to": "c"}
    assert has(lines(tmp_path, {"reports": [r]}), "REQ-1267 REQ-800 blocked relay fix800d")
    assert not has(lines(tmp_path, {"reports": [{**r, "redispatch": {"seed": "discover-samples"}}]}), "REQ-1267")


def test_req1103_walk_identity_grant_is_one_scratch_schema_not_the_catalog():
    import grant_walk_identity as G
    plan = G.schema_grant_plan("walk-sp", "main", "walk_scratch")
    assert plan[1] == "GRANT USE SCHEMA, SELECT, READ VOLUME ON SCHEMA `main`.`walk_scratch` TO `walk-sp`"
    assert not any("ON CATALOG" in l and "SELECT" in l for l in plan)
    assert G.main(["--schema", "walk-sp", "main.walk_scratch"]) == 0
