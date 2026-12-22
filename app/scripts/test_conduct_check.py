import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import conduct_check as cc


def test_lookup_batch_without_scout_flagged_req0867():
    events = [
        {"kind": "lookup_batch", "id": "a", "calls": 4, "agent": "inline"},
        {"kind": "lookup_batch", "id": "b", "calls": 4, "agent": "scout"},
        {"kind": "lookup_batch", "id": "c", "calls": 1, "agent": "inline"},
    ]
    assert cc.unscouted_batches(events) == ["a"]


def test_opus_without_gate_failed_twice_tag_flagged_req0868():
    events = [
        {"kind": "session_create", "id": "a", "model": "claude-opus-5-5", "tag": ""},
        {"kind": "session_create", "id": "b", "model": "claude-opus-5-5", "tag": "OPUS: gate-failed-twice run-9"},
        {"kind": "session_create", "id": "c", "model": "claude-sonnet-5-5", "tag": ""},
    ]
    assert cc.untagged_opus(events) == ["a"]


def test_late_or_missing_deadline_post_flagged_req0869():
    events = [
        {"kind": "deadline", "name": "ci", "due": "2026-12-13T16:15Z"},
        {"kind": "deadline", "name": "burn", "due": "2026-12-13T16:15Z"},
        {"kind": "deadline", "name": "ok", "due": "2026-12-13T16:15Z"},
        {"kind": "post", "name": "ci", "at": "2026-12-13T16:40Z"},
        {"kind": "post", "name": "ok", "at": "2026-12-13T16:10Z"},
    ]
    assert cc.missed_deadlines(events) == ["ci", "burn"]


def test_queued_walk_without_result_flagged_req0870():
    events = [
        {"kind": "queued_walk", "id": "ttfuc"},
        {"kind": "queued_walk", "id": "merge"},
        {"kind": "walk_result", "id": "merge"},
    ]
    assert cc.walks_without_result(events) == ["ttfuc"]


def test_walk_plan_over_cap_or_unspread_flagged_req0873():
    walks = [{"kind": "walk", "id": str(i), "workspace": "w1"} for i in range(7)]
    assert cc.walk_plan_violations(walks) == ["over_cap:7", "unspread:1"]
    ok = [{"kind": "walk", "id": str(i), "workspace": f"w{i % 3}"} for i in range(6)]
    assert cc.walk_plan_violations(ok) == []


def test_done_session_not_closed_flagged_req0876():
    events = [
        {"kind": "done", "session": "featwalkA"},
        {"kind": "close_request", "session": "cls5k2"},
        {"kind": "done", "session": "schemawalk"},
        {"kind": "closed", "session": "schemawalk"},
    ]
    assert cc.unclosed_sessions(events) == ["featwalkA", "cls5k2"]


def test_builder_refill_short_flagged_req0914():
    events = [
        {"kind": "builder_count", "at": "a", "live": 5, "on_features": 4},
        {"kind": "builder_count", "at": "b", "live": 6, "on_features": 3},
        {"kind": "builder_count", "at": "c", "live": 6, "on_features": 4},
    ]
    assert cc.builder_refill_short(events) == ["a", "b"]


def test_selfwake_sweep_not_by_scout_flagged_req0915():
    events = [
        {"kind": "selfwake", "at": "04:09", "agent": "scout", "action": "sweep"},
        {"kind": "selfwake", "at": "04:19", "agent": "inline", "action": "sweep"},
    ]
    assert cc.selfwake_not_scout(events) == ["04:19"]


def test_selfwake_pausing_work_flagged_req0916():
    events = [
        {"kind": "selfwake", "at": "04:19", "agent": "scout", "action": "sweep"},
        {"kind": "selfwake", "at": "04:29", "agent": "scout", "action": "pause"},
        {"kind": "selfwake", "at": "04:39", "agent": "scout", "action": "stop"},
    ]
    assert cc.selfwake_halts_work(events) == ["04:29", "04:39"]


def test_selfwake_gap_over_ten_minutes_flagged_req0917():
    events = [
        {"kind": "selfwake", "minute": 249},
        {"kind": "selfwake", "minute": 259},
        {"kind": "selfwake", "minute": 280},
    ]
    assert cc.selfwake_gaps(events) == [280]


def test_incomplete_run_post_flagged_req0926():
    events = [
        {"kind": "run_post", "id": "a", "run_id": "r1", "state": "RUNNING", "due": "11:30Z", "latest": "11:30Z"},
        {"kind": "run_post", "id": "b", "run_id": "", "state": "RUNNING", "due": "11:30Z", "latest": "11:30Z"},
        {"kind": "run_post", "id": "c", "run_id": "r1", "state": "RUNNING", "due": "12:00Z", "latest": "11:30Z"},
    ]
    assert cc.incomplete_run_posts(events) == ["b", "c"]


def test_shown_builders_under_target_flagged_req0929():
    events = [
        {"kind": "builder_report", "at": "a", "target": 6, "shown": 6},
        {"kind": "builder_report", "at": "b", "target": 6, "shown": 4},
    ]
    assert cc.shown_under_target(events) == ["b"]


def test_go_without_ack_flagged_req1464():
    events = [{"kind": "go", "id": "a"}, {"kind": "go", "id": "b"}, {"kind": "go_ack", "id": "b"}]
    assert cc.go_unacked(events) == ["a"]


def test_merge_of_parked_branch_flagged_d1945():
    events = [
        {"kind": "park", "branch": "int-a"},
        {"kind": "merge", "branch": "int-a"},
        {"kind": "park", "branch": "int-b"},
        {"kind": "unpark", "branch": "int-b"},
        {"kind": "merge", "branch": "int-b"},
    ]
    assert cc.parked_merges(events) == ["int-a"]


def test_second_suite_started_while_one_runs_flagged_d2017():
    events = [
        {"kind": "suite_start", "id": "z"},
        {"kind": "suite_start", "id": "i"},
        {"kind": "suite_end", "id": "z"},
        {"kind": "suite_end", "id": "i"},
        {"kind": "suite_start", "id": "n"},
    ]
    assert cc.overlapping_suites(events) == ["i"]


def test_dispatch_after_crash_guard_flagged_d2020():
    events = [
        {"kind": "dispatch", "id": "a"},
        {"kind": "load", "value": 92},
        {"kind": "dispatch", "id": "b"},
        {"kind": "load", "value": 45},
        {"kind": "dispatch", "id": "c"},
        {"kind": "load", "value": 30},
        {"kind": "dispatch", "id": "d"},
    ]
    assert cc.dispatch_under_load(events) == ["b", "c"]


def test_walk_grant_or_overlapping_discover_flagged_dwalk():
    events = [
        {"kind": "walk_action", "id": "a", "action": "grant"},
        {"kind": "walk_action", "id": "b", "action": "discover_schema", "discover_running": True},
        {"kind": "walk_action", "id": "c", "action": "discover_schema", "discover_running": False},
    ]
    assert cc.walk_scope_violations(events) == ["a", "b"]


def test_install_on_third_app_flagged_dtest14():
    events = [
        {"kind": "install", "id": "1", "app": "a"},
        {"kind": "install", "id": "2", "app": "b"},
        {"kind": "install", "id": "3", "app": "a"},
        {"kind": "install", "id": "4", "app": "c"},
    ]
    assert cc.extra_scratch_apps(events) == ["4"]


def test_empty_acceptance_not_taking_ask_flagged_dtriage():
    events = [
        {"kind": "row", "id": "a", "acceptance": "", "ask": "x", "acceptance_used": ""},
        {"kind": "row", "id": "b", "acceptance": "", "ask": "x", "acceptance_used": "x"},
        {"kind": "row", "id": "c", "acceptance": "y", "ask": "x", "acceptance_used": "y"},
    ]
    assert cc.unmatched_acceptance(events) == ["a"]


def test_superseded_row_without_successor_flagged_dc1():
    events = [
        {"kind": "row", "id": "REQ-021", "state": "SUPERSEDED", "superseded_by": ""},
        {"kind": "row", "id": "REQ-022", "state": "SUPERSEDED", "superseded_by": "REQ-119"},
        {"kind": "row", "id": "REQ-023", "state": "OPEN"},
    ]
    assert cc.superseded_without_link(events) == ["REQ-021"]


def test_notebook_merge_during_freeze_flagged_dnbfreeze():
    events = [
        {"kind": "freeze_start"},
        {"kind": "merge", "branch": "a", "touches_notebook": True},
        {"kind": "merge", "branch": "b", "touches_notebook": False},
        {"kind": "freeze_end"},
        {"kind": "merge", "branch": "c", "touches_notebook": True},
    ]
    assert cc.freeze_merges(events) == ["a"]


def test_second_or_early_prerelease_flagged_done_rc():
    events = [
        {"kind": "prerelease", "id": "early"},
        {"kind": "agentic_merged"},
        {"kind": "prerelease", "id": "second"},
    ]
    assert cc.rc_violations(events) == ["early", "second"]
    assert cc.rc_violations([{"kind": "agentic_merged"}, {"kind": "prerelease", "id": "only"}]) == []


def test_amr_ask_without_denial_or_destructive_flagged_dc74():
    events = [
        {"kind": "amr_ask", "id": "1", "denial_quote": "", "destructive": False},
        {"kind": "amr_ask", "id": "2", "denial_quote": "permission denied", "destructive": False},
        {"kind": "amr_ask", "id": "3", "denial_quote": "", "destructive": True},
    ]
    assert cc.unjustified_asks(events) == ["1"]


def test_strike_deadline_lane_unverified_or_coordinator_unclosed_flagged_req0842():
    events = [
        {"kind": "lane_deadline", "lane": "ok", "deadline": "2026-12-13T14:15Z"},
        {"kind": "lane_on_dev", "lane": "ok", "at": "2026-12-13T14:10Z", "ls_remote": True},
        {"kind": "lane_deadline", "lane": "late", "deadline": "2026-12-13T14:15Z"},
        {"kind": "lane_on_dev", "lane": "late", "at": "2026-12-13T14:20Z", "ls_remote": True},
        {"kind": "lane_deadline", "lane": "unchecked", "deadline": "2026-12-13T14:15Z"},
        {"kind": "lane_on_dev", "lane": "unchecked", "at": "2026-12-13T14:00Z", "ls_remote": False},
        {"kind": "strike_close", "session": "c67"},
        {"kind": "strike_close", "session": "c68"},
        {"kind": "session_closed", "session": "c68"},
    ]
    assert cc.strike_followups_missed(events) == ["late", "unchecked", "c67"]


def test_walks_unrebuilt_after_script_fault():
    events = [
        {"kind": "walk_report", "walk": "a", "status": "WAITING", "root_cause": "script_fault"},
        {"kind": "walk_report", "walk": "b", "status": "WAITING", "root_cause": "script_fault"},
        {"kind": "walk_rebuilt", "walk": "b"},
        {"kind": "walk_report", "walk": "c", "status": "WAITING", "root_cause": "build"},
    ]
    assert cc.walks_unrebuilt_after_script_fault(events) == ["a"]


def test_closed_without_ci_rebase_merge_walk():
    events = [
        {"kind": "ci_green", "row": "full"}, {"kind": "rebase_clean", "row": "full"},
        {"kind": "merged", "row": "full"}, {"kind": "walked", "row": "full"},
        {"kind": "row_closed", "row": "full"},
        {"kind": "ci_green", "row": "part"}, {"kind": "merged", "row": "part"},
        {"kind": "row_closed", "row": "part"},
        {"kind": "row_closed", "row": "bare"},
    ]
    assert cc.closed_without_ci_rebase_merge_walk(events) == ["part", "bare"]


def test_closed_without_ui_ci_and_two_viewports():
    events = [
        {"kind": "ui_ci_green", "row": "ok"}, {"kind": "walk_pass", "row": "ok", "viewports": ["1440x900", "1280x800"]},
        {"kind": "row_closed", "row": "ok"},
        {"kind": "ui_ci_green", "row": "one"}, {"kind": "walk_pass", "row": "one", "viewports": ["1440x900"]},
        {"kind": "row_closed", "row": "one"},
        {"kind": "walk_pass", "row": "noci", "viewports": ["1440x900", "1280x800"]},
        {"kind": "row_closed", "row": "noci"},
    ]
    assert cc.closed_without_ui_ci_and_two_viewports(events) == ["one", "noci"]


def test_merge_done_without_green_ci():
    events = [
        {"kind": "merge_done", "sha": "a1"}, {"kind": "merge_done", "sha": "b2"}, {"kind": "merge_done", "sha": "c3"},
        {"kind": "ci_result", "sha": "a1", "state": "green"}, {"kind": "ci_result", "sha": "b2", "state": "red"},
    ]
    assert cc.merge_done_without_green_ci(events) == ["b2", "c3"]


def test_fixed_walks_not_rerun():
    events = [
        {"kind": "walk_report", "walk": "a", "status": "WAITING", "script_fault_fixed": True},
        {"kind": "walk_report", "walk": "b", "status": "WAITING", "script_fault_fixed": True},
        {"kind": "walk_started", "walk": "b"},
        {"kind": "walk_report", "walk": "c", "status": "WAITING", "script_fault_fixed": False},
    ]
    assert cc.fixed_walks_not_rerun(events) == ["a"]


def test_waiting_runs_without_result():
    events = [
        {"kind": "walk_report", "walk": "w", "status": "WAITING", "run": "r1"},
        {"kind": "walk_report", "walk": "w", "status": "WAITING", "run": "r2"},
        {"kind": "walk_result", "run": "r2", "verdict": "PASS"},
        {"kind": "walk_report", "walk": "w", "status": "WAITING", "run": "r3"},
        {"kind": "walk_result", "run": "r3", "verdict": "RUNNING"},
    ]
    assert cc.waiting_runs_without_result(events) == ["r1", "r3"]


def test_relays_with_install_pending():
    events = [
        {"kind": "relay", "walk": "a", "install_pending": True},
        {"kind": "relay", "walk": "b", "install_pending": True},
        {"kind": "install_done", "walk": "b"},
        {"kind": "relay", "walk": "c", "install_pending": False},
    ]
    assert cc.relays_with_install_pending(events) == ["a"]


def test_merges_missed_by_deadline_through_main(tmp_path, capsys):
    import json
    events = [
        {"kind": "merge_deadline", "branch": "ci070", "due": "17:30"},
        {"kind": "merge_deadline", "branch": "upgwalk", "due": "17:30"},
        {"kind": "merge_deadline", "branch": "late", "due": "17:30"},
        {"kind": "merge_deadline", "branch": "unproven", "due": "17:30"},
        {"kind": "merge_landed", "branch": "ci070", "at": "17:10", "ls_remote": "abc refs/heads/dev"},
        {"kind": "red_quoted", "branch": "upgwalk", "at": "17:20", "dev_ci_run": "r1"},
        {"kind": "merge_landed", "branch": "late", "at": "18:00", "ls_remote": "def refs/heads/dev"},
        {"kind": "merge_landed", "branch": "unproven", "at": "17:00"},
    ]
    path = tmp_path / "ev.jsonl"
    path.write_text("\n".join(json.dumps(e) for e in events))
    assert cc.main(str(path)) == 1
    out = capsys.readouterr().out
    assert "REQ-1017: late" in out and "REQ-1017: unproven" in out
    assert "ci070" not in out and "upgwalk" not in out
