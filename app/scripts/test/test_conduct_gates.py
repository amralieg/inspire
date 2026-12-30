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


def test_must_fail_REQ_0811_beat_sections_without_measured_eta_disk_or_burn_runs_through_the_entry():
    good = "beat 02:35Z rate 4 rows/h ETA 3.5h, disk 61% free, family burn $12/h incl builders\nfeatures 3 RC ETA 18:40Z\n"
    assert C.text_gates("", good, None, C.date.today())["beat_sections"] == []
    lines = C.gates(FIXTURE, now=2_000_000_000)["beat_sections"]
    bad = [l for l in lines if l.startswith("REQ-0811 ")]
    assert len(bad) == 1 and "ETA" in bad[0] and "burn" in bad[0]


def test_must_fail_REQ_0815_open_high_defect_without_continuing_builder_is_flagged_through_the_entry():
    ok = "wscale2 fixed X, Classify 504 open High; wscale3 continues\nother open Critical, dispatched cls5k\nall closed\n"
    assert C.text_gates("", ok, None, C.date.today())["report_open_defect_check"] == []
    lines = C.gates(FIXTURE, now=2_000_000_000)["report_open_defect_check"]
    assert len(lines) == 1 and lines[0].startswith("REQ-0815 ")
    assert len(C.text_gates("", "bug open critical, will look\n", None, C.date.today())["report_open_defect_check"]) == 1


def test_must_fail_REQ_0811_beat_without_measured_eta_disk_or_burn_runs_through_the_entry():
    good = "beat 02:35Z rate 4 rows/h ETA 3.5h, disk 61% free, family burn $12/h incl builders\n"
    assert C.text_gates("", good, None, C.date.today())["beat_report_check"] == []
    lines = C.gates(FIXTURE, now=2_000_000_000)["beat_report_check"]
    assert len(lines) == 1 and lines[0].startswith("REQ-0811 ") and "ETA" in lines[0] and "burn" in lines[0]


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


def test_must_fail_REQ_0810_disk_below_floor_and_finished_folders_reach_the_builder_gate():
    state = {"disk": {"free_pct": 12, "finished": ["wt-done1"]}}
    lines = C.state_gates(state, 0)["builder_sweep"]
    assert any("12% free" in l for l in lines) and any(l.startswith("wt-done1:") for l in lines)
    assert C.state_gates({"disk": {"free_pct": 60, "finished": []}}, 0)["builder_sweep"] == []


def test_must_fail_REQ_0933_a_beat_missing_a_milestone_date_is_flagged_through_the_entry(tmp_path):
    (tmp_path / "conduct.json").write_text('{"milestones": [{"id": "RC2", "due": "2026-01-09T12:00Z"}]}')
    (tmp_path / "beat.txt").write_text("all quiet")
    assert any("REQ-0933" in v and "RC2" in v for v in C.gates(tmp_path)["beat_milestones"])
    (tmp_path / "beat.txt").write_text("RC2 due 2026-01-09T12:00Z")
    assert C.gates(tmp_path)["beat_milestones"] == []


def test_must_fail_REQ_1007_a_forbidden_commit_that_is_an_ancestor_of_the_ref_runs_through_the_entry(tmp_path):
    import subprocess
    def git(*a):
        return subprocess.run(["git", "-C", str(tmp_path), "-c", "user.name=t", "-c", "user.email=t@t", *a], capture_output=True, text=True, check=True).stdout.strip()
    git("init", "-q")
    git("commit", "-q", "--allow-empty", "-m", "base")
    git("commit", "-q", "--allow-empty", "-m", "banned")
    banned = git("rev-parse", "HEAD")
    git("commit", "-q", "--allow-empty", "-m", "after")
    s = {"forbidden": [banned], "issue_rows": [banned], "repo": str(tmp_path)}
    assert any("is an ancestor of HEAD" in l for l in C.state_gates(s, 2_000_000_000)["coordinator_conduct_rulings"])
    git("checkout", "-q", "-b", "side", "HEAD~2")
    s["ref"] = "side"
    assert not any("ancestor" in l for l in C.state_gates(s, 2_000_000_000)["coordinator_conduct_rulings"])


def test_must_fail_REQ_0902_REQ_0903_bundled_merge_and_early_queued_walk_run_through_the_entry(tmp_path):
    lines = run_events(tmp_path, [
        {"kind": "ci_clean", "id": "l1", "t": "2026-12-14T01:00Z"}, {"kind": "merge", "id": "m1", "lanes": ["l1", "l2"], "t": "2026-12-14T01:05Z"},
        {"kind": "merge", "id": "m2", "lanes": ["l3"], "t": "2026-12-14T01:06Z"},
        {"kind": "walk_start", "id": "w1", "app": "genapp", "queued": True, "t": "2026-12-14T01:30Z"},
        {"kind": "app_installed", "id": "g2", "t": "2026-12-14T02:10Z", "due": "2026-12-14T02:00Z"},
        {"kind": "walk_start", "id": "w2", "app": "g2", "queued": True, "t": "2026-12-14T02:20Z"}])
    for needle in ("bundles 2 lanes", "merged without green CI", "before App genapp was installed", "after its deadline"):
        assert any(needle in l for l in lines), needle


def test_must_keep_REQ_0902_REQ_0903_single_lane_green_merge_and_walk_after_install_pass(tmp_path):
    assert [l for l in run_events(tmp_path, [
        {"kind": "ci_clean", "id": "l1", "t": "2026-12-14T01:00Z"}, {"kind": "merge", "id": "m1", "lanes": ["l1"], "t": "2026-12-14T01:05Z"},
        {"kind": "app_installed", "id": "g", "t": "2026-12-14T01:50Z", "due": "2026-12-14T02:00Z"},
        {"kind": "walk_start", "id": "w1", "app": "g", "queued": True, "t": "2026-12-14T02:05Z"}]) if "REQ-090" in l] == []


def test_must_fail_req1617_no_live_walk_asserts_the_superseded_column_only_data_filter():
    walk = pathlib.Path(C.REPO_ROOT) / "app" / "scripts" / "live_walk"
    stale = [f.name for f in walk.glob("walkbatch*.mjs") if "step('REQ-383'" in f.read_text() or "'REQ-383':" in f.read_text()]
    assert stale == []


def test_must_fail_req1617_no_test_or_walk_doc_mentions_req383_without_its_superseding_decision():
    app = pathlib.Path(C.REPO_ROOT) / "app"
    text = (".md", ".mjs", ".js", ".py", ".jsx", ".tsv", ".txt", ".csv", ".json")
    files = [f for root in ("walks", "frontend/test", "backend/test", "agent/tests", "agent/agent/app_shell/web/test", "scripts/live_walk") for f in (app / root).rglob("*") if f.is_file() and f.suffix in text and "node_modules" not in f.parts]
    stale = [f"{f.relative_to(app)}:{n}" for f in files for n, line in enumerate(f.read_text(encoding="utf-8", errors="ignore").splitlines(), 1) if "REQ-383" in line and "D-G53-12" not in line and "replaces REQ-383" not in line]
    assert stale == []


def test_must_fail_REQ_1306_REQ_1332_premerge_runs_both_blocked_checks(tmp_path):
    lines = (SCRIPTS / "premerge-check.sh").read_text().splitlines()
    for var, script, bad in (("REPORT_TSV", "blocked_tsv_check.py", "REQ-1\tBLOCKED-RUN\tabc1234\t\tno build\n"),
                             ("RELAY_TEXT", "blocked_relay_check.py", "fix1 BLOCKED no installable build\n")):
        line = next((l for l in lines if script in l and var in l), None)
        assert line, f"premerge-check.sh does not run {script} on ${var}"
        f = tmp_path / f"in {var}"
        for text, rc in ((bad, 1), ("fix1 DONE\n", 0)):
            f.write_text(text)
            r = subprocess.run(["bash", "-euc", line], cwd=SCRIPTS.parent, capture_output=True, text=True, env={"PATH": "/usr/bin:/bin", var: str(f)})
            assert r.returncode == rc, (var, text, r.stdout + r.stderr)
        assert subprocess.run(["bash", "-euc", line], cwd=SCRIPTS.parent, env={"PATH": "/usr/bin:/bin"}).returncode == 0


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


def test_must_fail_REQ_1411_an_ended_walk_owing_cleanup_runs_through_the_entry():
    assert "walk cleanup owed: w1" in C.state_gates({"walk_status": [{"id": "w1", "state": "PASS", "cleanup": "owed"}]}, 2_000_000_000)["coord_status"]
    assert C.state_gates({"walk_status": [{"id": "w1", "state": "PASS", "cleanup": "done"}]}, 2_000_000_000)["coord_status"] == []


def test_must_fail_REQ_1401_a_refill_reply_short_of_the_live_target_runs_through_the_entry():
    assert "REQ-1401 live short by 3" in C.state_gates({"live_reply": "LIVE 11/14", "live_target": 14}, 2_000_000_000)["coord_status"]
    assert C.state_gates({"live_reply": "LIVE 14/14", "live_target": 14}, 2_000_000_000)["coord_status"] == []
    assert "REQ-1401 live short by 14" in C.state_gates({"live_reply": "no count", "live_target": 14}, 2_000_000_000)["coord_status"]


def test_must_fail_REQ_0840_a_session_revived_through_emit_shows_no_delivery_line_before_the_deadline(tmp_path):
    (tmp_path / "events.jsonl").write_text(json.dumps({"t": "2026-12-13T13:27Z", "kind": "session_down", "id": "s1"}) + "\n")
    ev = C.emit(tmp_path, "revived", {"id": "s1"})
    assert ev["deadline_at"] > time.time()
    assert not any("REQ-0840" in v for v in C.event_gate(tmp_path))
    raw = [{"kind": "session_down", "id": "s2"}, {"kind": "revived", "id": "s2"}]
    assert any("revived but no delivery shown" in v for v in C.down_without_revive_delivery(raw, None))


def test_D_NO30M_the_30m_row_copy_is_excluded_from_the_row_walk_and_no_live_walk_builds_one():
    walks = SCRIPTS / "live_walk"
    entry = next(l for l in (walks / "walkx1.mjs").read_text().splitlines() if "'REQ-048'" in l and "async" in l)
    assert "D-NO30M" in entry and "blocked: true" in entry
    assert not [p.name for p in walks.glob("*.mjs") if re.search(r"30_?000_?000|\b30M\b", p.read_text())
                and p.name != "walkx1.mjs"]


def test_must_fail_REQ_0839_a_session_shut_down_and_never_revived_is_named_and_a_delivered_one_is_not():
    down = [{"kind": "session_down", "id": "s3"}]
    assert any("s3: shut down and never revived" in v for v in C.down_without_revive_delivery(down, None))
    assert C.down_without_revive_delivery(down + [{"kind": "delivered", "id": "s3"}], None) == []
    revived = down + [{"kind": "revived", "id": "s3"}]
    assert any("s3: revived but no delivery shown" in v for v in C.down_without_revive_delivery(revived, None))
    assert C.down_without_revive_delivery(down + [{"kind": "revived", "id": "s3", "deadline_at": 1}], None) == []
    assert C.down_without_revive_delivery(revived + [{"kind": "delivered", "id": "s3"}], None) == []


def uncalled_gate_modules(scripts=SCRIPTS):
    entry = "".join(p.read_text(encoding="utf-8") for p in scripts.glob("conduct_*.py"))
    return [m for m in gate_modules(scripts) if not re.search(r"\b%s\.\w+\(" % m, entry)]


def test_must_fail_REQ_1621_a_gate_module_the_entry_never_calls_is_reported(tmp_path):
    assert uncalled_gate_modules() == []
    for p in SCRIPTS.glob("*.py"):
        (tmp_path / p.name).write_text(p.read_text(encoding="utf-8"), encoding="utf-8")
    (tmp_path / "planted_gate.py").write_text("def violations(text):\n    return []\n", encoding="utf-8")
    assert uncalled_gate_modules(tmp_path) == ["planted_gate"]


def test_must_fail_REQ_1462_open_features_are_worked_first_and_a_green_row_is_merged_at_once():
    bad = {"feature_rows_unstaffed": 3, "builders": [{"state": "running", "kind": "issue"}, {"state": "running", "kind": "feature"}],
           "green_unmerged": [{"row": "REQ-1", "green_min": 45}, {"row": "REQ-2", "green_min": 5}]}
    got = C.capacity_floors(bad)
    assert "REQ-1462 3 open feature rows have no builder while 1 builders work issues" in got
    assert "REQ-1462 REQ-1 green for 45 min and not merged, 30 allowed" in got
    assert not any("REQ-2 " in l for l in got)


def test_must_keep_REQ_1462_features_staffed_and_green_rows_merged_pass():
    ok = {"feature_rows_unstaffed": 0, "builders": [{"state": "running", "kind": "issue"}], "green_unmerged": [{"row": "REQ-1", "green_min": 10}]}
    assert not any(l.startswith("REQ-1462") for l in C.capacity_floors(ok))
    assert C.capacity_floors({"feature_rows_unstaffed": 2, "builders": [{"state": "running", "kind": "feature"}]}) == []
