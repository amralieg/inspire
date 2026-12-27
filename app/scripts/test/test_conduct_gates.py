import json
import pathlib
import re
import subprocess
import sys
import time

SCRIPTS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS))
import conduct_check as C  # noqa: E402

FIXTURE = SCRIPTS / "test" / "conduct_fixture"
GATE = re.compile(r"^(def violations\(|def check\(|CHECKS\b|RULES\b|def merge_claims_without_sha\(|def check_reply\(|def walk_checks\(|def route_walk_cmds\(|def classify_ci\(|def unclean\(|def action\()", re.M)


def gate_modules(scripts=SCRIPTS):
    return sorted(p.stem for p in scripts.glob("*.py") if GATE.search(p.read_text(encoding="utf-8")) and p.stem not in ("conduct_check", "conduct_common", "secret_scan"))


def test_must_fail_every_gate_module_is_called_by_the_entry_and_fires_on_the_fixture():
    found = C.gates(FIXTURE, now=2_000_000_000)
    assert set(gate_modules()) | {"conduct_check"} <= set(found)
    assert [g for g, v in found.items() if not v] == []
    assert C.main(["conduct_check.py", "gates", str(FIXTURE), "--self-test"]) == 0


def test_must_fail_an_unwired_gate_breaks_the_self_test(monkeypatch, capsys):
    monkeypatch.setattr(C.relay_rows_check, "violations", lambda text: [])
    assert C.main(["conduct_check.py", "gates", str(FIXTURE), "--self-test"]) == 1
    assert "silent relay_rows_check" in capsys.readouterr().out


def test_must_fail_REQ_1121_and_REQ_1123_rules_run_through_the_entry():
    lines = C.gates(FIXTURE)["conduct_check"]
    assert any(l.startswith("REQ-1121 ") for l in lines) and any(l.startswith("REQ-1123 ") for l in lines)


def test_must_keep_an_empty_state_folder_passes(tmp_path):
    assert C.main(["conduct_check.py", "gates", str(tmp_path)]) == 0


def test_must_fail_premerge_runs_the_gate_entry():
    line = next(l for l in (SCRIPTS / "premerge-check.sh").read_text().splitlines() if "conduct_check.py gates" in l)
    r = subprocess.run(["bash", "-euc", line], cwd=SCRIPTS.parent, capture_output=True, text=True, env={"PATH": "/usr/bin:/bin"})
    assert r.returncode == 0, r.stdout + r.stderr
    assert re.search(r"(\d+) of \1 gates fire", r.stdout)


def test_must_fail_REQ_702_REQ_750_REQ_759_heartbeat_and_comment_checks_run_through_the_entry(tmp_path):
    found = C.gates(FIXTURE)
    assert "no 'Yet to come' row" in found["heartbeat_format"]
    assert any("no screenshot" in l for l in found["comment_verdicts"])
    (tmp_path / "beat.txt").write_text("Done | ETA DONE 18:40Z\nYet to come | REQ-1 19:10Z, live run 19:30Z\nwalk: owner comment on Home: bigger logo\n")
    (tmp_path / "comment_verdicts.json").write_text('[{"comment": "bigger logo", "screen": "Home", "verdict": "not met", "screenshot": "a.png"}]')
    found = C.gates(tmp_path)
    assert found["heartbeat_format"] == [] and found["comment_verdicts"] == []
    (tmp_path / "beat.txt").write_text("Done | ETA 120m\nYet to come | REQ-1 19:10Z\n")
    found = C.gates(tmp_path)
    assert found["heartbeat_format"] == ["ETA in a duration, not a UTC clock time: ETA 120m"]
    assert found["comment_verdicts"] == ["owner comment on Home: bigger logo: not met and not re-checked in the walk"]


def test_must_fail_REQ_1007_unruled_check_change_and_forbidden_merge_run_through_the_entry():
    lines = C.gates(FIXTURE, now=2_000_000_000)["coordinator_conduct_rulings"]
    assert any("R01 Open App link" in l for l in lines) and any("abc1234 was merged" in l for l in lines)


def test_must_fail_REQ_1621_a_planted_gate_module_the_entry_never_calls_is_reported(tmp_path):
    found = C.gates(FIXTURE, now=2_000_000_000)
    assert sorted((set(gate_modules()) | {"conduct_check"}) - set(found)) == []
    for stub in ("def violations(text):\n    return []\n", "def check(state):\n    return []\n", "CHECKS = []\n"):
        (tmp_path / "planted_gate.py").write_text(stub)
        assert sorted((set(gate_modules(tmp_path)) | {"conduct_check"}) - set(found)) == ["planted_gate"]


def test_must_fail_REQ_1226_undeletable_scratch_app_without_amr_asks_step_runs_through_the_entry():
    s = {"scratch_apps": [{"name": "a", "state": "up", "delete_denied": True}]}
    assert any(l.startswith("REQ-1226 ") for l in C.state_gates(s, 2_000_000_000)["coord_conduct_check"])
    s["scratch_apps"][0]["amr_asks_step"] = 6
    assert not any(l.startswith("REQ-1226 ") for l in C.state_gates(s, 2_000_000_000)["coord_conduct_check"])


def run_events(tmp_path, events):
    (tmp_path / "events.jsonl").write_text("".join(json.dumps(e) + "\n" for e in events))
    return C.gates(tmp_path)["conduct_check"]


def test_must_fail_REQ_1360_1361_1362_1363_1365_1366_rules_run_through_the_entry(tmp_path):
    lines = run_events(tmp_path, [
        {"kind": "run", "id": "r1", "state": "running", "t": "2026-12-27T00:00Z"},
        {"kind": "builder_done", "id": "b1", "branch": "fix/x", "t": "2026-12-27T00:00Z"},
        {"kind": "ci_submit", "branch": "fix/y", "t": "2026-12-27T00:00Z"},
        {"kind": "walk_waiting", "id": "w1", "build_run": "1", "t": "2026-12-27T00:00Z"},
        {"kind": "walk_pass", "id": "w2", "t": "2026-12-27T00:00Z"},
        {"kind": "redispatch", "from": "walk445i", "name": "walk445i", "t": "2026-12-27T00:00Z"}])
    for rid in ("1366", "1362", "1360", "1363", "1365", "1361"):
        assert any(f"REQ-{rid} " in l for l in lines), rid


def test_must_keep_REQ_1360_1366_clean_events_pass(tmp_path):
    assert run_events(tmp_path, [
        {"kind": "run", "id": "r1", "state": "running", "t": "2026-12-27T00:00Z"}, {"kind": "watcher", "run": "r1", "t": "2026-12-27T00:00Z"},
        {"kind": "builder_done", "id": "b1", "branch": "fix/x", "t": "2026-12-27T00:00Z"}, {"kind": "ci_submit", "branch": "fix/x", "baseline": "9", "t": "2026-12-27T00:00Z"},
        {"kind": "walk_waiting", "id": "w1", "build_run": "1", "app": "a", "row": "REQ-1", "t": "2026-12-27T00:00Z"},
        {"kind": "walk_pass", "id": "w2", "t": "2026-12-27T00:00Z"}, {"kind": "ci_clean", "id": "w2", "t": "2026-12-27T00:00Z"},
        {"kind": "redispatch", "from": "walk445i", "name": "walk445i2", "t": "2026-12-27T00:00Z"}]) == []


def test_must_fail_req1335_beat_names_features_and_rc_eta_through_the_entry():
    assert C.text_gates("", "merged lane x", None, C.date.today())["beat_sections"] == ["beat lacks features", "beat lacks RC ETA"]
    assert C.text_gates("", "features: 3 RC ETA 18:40Z", None, C.date.today())["beat_sections"] == []


def test_must_fail_REQ_1264_to_1288_governor_state_rules_run_through_the_entry():
    s = {"beat": {"sent": True}, "rollover": {"to": "C85"}, "takeover": {"idle_builders": ["b"], "resolved_builders": []}, "non_admin_403s": [{"path": "/x"}]}
    got = C.state_gates(s, 2_000_000_000)["coord_conduct_check"]
    for tag in ("REQ-1264 ", "REQ-1270 ", "REQ-1282 ", "REQ-1288 "):
        assert any(l.startswith(tag) for l in got), tag
    assert not any(l.startswith("REQ-12") for l in C.state_gates({"beat": {"sent": True, "merged": ["a"]}}, 2_000_000_000)["coord_conduct_check"])


def test_must_fail_REQ_1455_to_1465_capacity_floors_run_through_the_entry():
    lines = C.gates(FIXTURE, now=2_000_000_000)["capacity_floors"]
    for tag in ("REQ-1456 profile my-uae has 2", "REQ-1455 REQ-1458 REQ-1459 1 builders live, 28 wanted", "REQ-1461 delivered_1h 1", "REQ-1462 19 open", "REQ-1465 coordinator C99 runs on mac", "REQ-1463 resume missing cron_recreated"):
        assert any(l.startswith(tag) for l in lines), tag


def test_must_keep_REQ_1455_to_1465_a_compliant_state_passes():
    ok = {"profiles": [{"name": "p", "active_ci": 4}], "open_feature_rows": 1, "open_high_issues": 1, "builders": [{"state": "running"}, {"state": "running"}], "delivered_1h": 4, "beat_posted": True,
          "coordinators": [{"name": "C1", "host": "arclet-x"}], "resume": {k: True for k in ("handoff_check_ok", "cron_recreated", "queued_redispatched", "answered_first")}}
    assert C.capacity_floors(ok) == [] and C.capacity_floors({}) == []
def test_must_fail_REQ_1018_evidence_gate_fires_on_the_fixture_and_go_quiet_without_their_input(tmp_path):
    import shutil
    found = C.gates(FIXTURE, now=2_000_000_000)
    assert found["evidence_lines_check"] == ["REQ-9004: no evidence line"]
    shutil.copytree(FIXTURE, tmp_path / "f")
    state = json.loads((tmp_path / "f" / "state.json").read_text())
    state["evidence"] = {"tsv": "REQ-9004\tCODED\tabc1234\ta/b.py:3\tdone", "rows": ["REQ-9004"]}
    (tmp_path / "f" / "state.json").write_text(json.dumps(state))
    quiet = C.gates(tmp_path / "f", now=2_000_000_000)
    assert quiet["evidence_lines_check"] == [] and "dev_ci_green" not in found and "ci_proof_gate" not in found


def test_must_fail_duplicate_wired_test_is_gone_and_its_neighbours_carry_no_comment_lines():
    unit = SCRIPTS.parent / "agent" / "tests" / "unit"
    assert not (unit / "req1018_req0841_wired_test.py").exists()
    for name in ("ledger_publish_refusal_test.py", "d_scope_2a_test.py"):
        assert not [n for n, line in enumerate((unit / name).read_text(encoding="utf-8").splitlines(), 1) if line.lstrip().startswith("#")], name


def test_must_fail_REQ_1092_a_succeeded_run_with_a_saved_continuation_not_launched_is_reported_through_the_entry():
    w = {"run": "r1", "state": "SUCCESS", "cmd": "node g.mjs --dash {d}", "args": {"d": "D"}, "rows": "R01"}
    got = C.state_gates({"waiting_walks": [w]}, 2_000_000_000)["coord_status"]
    assert got == ["REQ-1092 run r1 succeeded, continuation not launched: node g.mjs --dash D R01"]
    assert C.state_gates({"waiting_walks": [dict(w, continued=True), dict(w, state="RUNNING")]}, 2_000_000_000)["coord_status"] == []


def test_must_fail_REQ_1152_unreadable_tables_and_walk593a_viewports_run_through_the_entry():
    assert C.gates(FIXTURE, now=2_000_000_000)["unreadable_walk_rows"] == ["REQ-1152 data_access.tables_unreadable not named in the walk report", "REQ-1152 walk593a not walked at 1280x800"]


def test_must_keep_REQ_1152_named_tables_and_both_viewports_pass():
    assert C.unreadable_walk_rows({"unreadable_tables_named": True, "walk593a_viewports": ["1440x900", "1280x800"]}) == [] and C.unreadable_walk_rows({}) == []


def test_must_fail_REQ_1130_rows_024_065_048_not_walked_at_both_viewports_run_through_the_entry():
    assert C.gates(FIXTURE, now=2_000_000_000)["walk1130_rows"] == ["REQ-1130 REQ-065 not walked at 1280x800", "REQ-1130 REQ-048 not walked at 1440x900", "REQ-1130 REQ-048 not walked at 1280x800"]


def test_must_keep_REQ_1130_all_rows_both_viewports_pass():
    both = ["1440x900", "1280x800"]
    assert C.walk1130_rows({"walk1130_viewports": {"REQ-024": both, "REQ-065": both, "REQ-048": both}}) == [] and C.walk1130_rows({}) == []


def test_must_fail_REQ_0840_a_session_revived_through_emit_shows_no_delivery_line_before_the_deadline(tmp_path):
    (tmp_path / "events.jsonl").write_text(json.dumps({"t": "2026-12-13T13:27Z", "kind": "session_down", "id": "s1"}) + "\n")
    ev = C.emit(tmp_path, "revived", {"id": "s1"})
    assert ev["deadline_at"] > time.time()
    assert not any("REQ-0840" in v for v in C.event_gate(tmp_path))
    raw = [{"kind": "session_down", "id": "s2"}, {"kind": "revived", "id": "s2"}]
    assert any("revived but no delivery shown" in v for v in C.down_without_revive_delivery(raw, None))
