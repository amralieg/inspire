import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import ledger_conduct_check as c


def test_req1175_flags_eight_of_fourteen_and_keeps_fourteen():
    assert c.live_sessions(8) == ["live sessions 8 below the required 14"]
    assert c.live_sessions(14) == []


def test_req1205_flags_superseded_row_left_building():
    bad = "| REQ-9 | d | ask | BUILDING | x | y | Superseded: SUPERSEDED [dup] |"
    ok = "| REQ-9 | d | ask | SUPERSEDED | x | y | Superseded: SUPERSEDED [dup] |"
    assert c.superseded_still_live(bad) == ["REQ-9"]
    assert c.superseded_still_live(ok) == []


def test_req1213_flags_superseded_row_without_verified_commit():
    bad = "| REQ-9 | d | ask | SUPERSEDED | x | y | Superseded: SUPERSEDED [dup REQ-1] |"
    ok = "| REQ-9 | d | ask | SUPERSEDED | x | y | Superseded: SUPERSEDED [dup REQ-1 (verified on dev abc123)] |"
    assert c.superseded_without_commit(bad) == ["REQ-9"]
    assert c.superseded_without_commit(ok) == []


def test_req1222_flags_superseded_row_without_result_branch():
    bad = "| REQ-9 | d | ask | SUPERSEDED | x | y | Superseded: SUPERSEDED [dup REQ-1 (verified on dev)] |"
    ok = "| REQ-9 | d | ask | SUPERSEDED | x | y | Superseded: SUPERSEDED [dup (builder h9, result origin/s/h9, verified on dev)] |"
    assert c.superseded_without_result(bad) == ["REQ-9"]
    assert c.superseded_without_result(ok) == []


def test_req1279_flags_done_row_with_bare_done_evidence():
    bad = "| REQ-9 | d | ask | DONE |  | State as recorded: Urgent | Done | not in RC2 |"
    ok = "| REQ-9 | d | ask | DONE |  | State as recorded | Done on dev eed1aafeb6 | x |"
    assert c.done_without_evidence(bad) == ["REQ-9"]
    assert c.done_without_evidence(ok) == []


def test_req1286_flags_relay_row_without_receiving_coordinator():
    bad = "| REQ-9 | d | walkdevE report relayed to the team | DONE |"
    ok = "| REQ-9 | d | walkdevE report relayed to C85 (REQ-473) | DONE |"
    assert c.relay_without_coordinator(bad) == ["REQ-9"]
    assert c.relay_without_coordinator(ok) == []


def test_req1160_waiting_report_left_open():
    assert c.waiting_report_left_open("| REQ-9 | d | WAITING 1 | OPEN | c80 w (next) | e | a |") == ["REQ-9"]
    assert c.waiting_report_left_open("| REQ-9 | d | WAITING 1 | BUILDING | c80 w (next) | e | a |") == []


def test_req1161_waiting_without_next_lane():
    assert c.waiting_without_next_lane("| REQ-9 | d | WAITING 1 | BUILDING | c80 | e | a |") == ["REQ-9"]
    assert c.waiting_without_next_lane("| REQ-9 | d | WAITING 1 | BUILDING | c80 w (next) | e | a |") == []


def test_req1162_done_report_left_open():
    assert c.done_report_left_open("| REQ-9 | d | \"DONE. R37 PASS\" | OPEN | c80 | e | a |") == ["REQ-9"]
    assert c.done_report_left_open("| REQ-9 | d | \"DONE. R37 PASS\" | DONE | c80 | e | a |") == []


def test_req1165_waiting_without_acceptance():
    assert c.waiting_without_acceptance("| REQ-9 | d | WAITING 1 | BUILDING | c80 w (next) | e |  | x |") == ["REQ-9"]
    assert c.waiting_without_acceptance("| REQ-9 | d | WAITING 1 | BUILDING | c80 w (next) | e | both viewports | x |") == []


def test_req1166_already_done_without_walk():
    assert c.already_done_without_walk("| REQ-9 | d | DONE (ALREADY-DONE) | BUILDING | c80 | e | a | x |") == ["REQ-9"]
    assert c.already_done_without_walk("| REQ-9 | d | DONE (ALREADY-DONE) | BUILDING | c80 | e | REQ-4 walked at both viewports | x |") == []


def test_req1167_already_done_without_commit():
    assert c.already_done_without_commit("| REQ-9 | d | DONE (ALREADY-DONE) | BUILDING | c80 | no sha | a | x |") == ["REQ-9"]
    assert c.already_done_without_commit("| REQ-9 | d | DONE (ALREADY-DONE) | BUILDING | c80 | 0c3d51bab | a | x |") == []


def test_req0815_merged_without_sha():
    assert c.merged_without_sha("| REQ-9 | d | (builder w) fixed | BUILDING | merged dev soon |") == ["REQ-9"]
    assert c.merged_without_sha("| REQ-9 | d | (builder w) fixed | BUILDING | merged dev 046d3992d |") == []


def test_req0818_builder_done_without_sha():
    assert c.builder_done_without_sha("| REQ-9 | d | (builder w) DONE | DONE | x |") == ["REQ-9"]
    assert c.builder_done_without_sha("| REQ-9 | d | (builder w) DONE 6b8ac07ae | DONE | x |") == []


def test_req0853_conditional_merge_without_count():
    ask = "| REQ-9 | d | merge datastep if c69_cmp_ds3 shows new=0 | DONE | dev 303454e6f |"
    assert c.conditional_merge_without_count(ask) == ["REQ-9"]
    assert c.conditional_merge_without_count(ask.replace("dev 303454e6f", "CI new 4")) == []


def test_suite_report_without_fix():
    red = "| REQ-9 | d | (coordinator) suite on int2 abc: 21 failures | OPEN | x |"
    assert c.suite_report_without_fix(red) == ["REQ-9"]
    assert c.suite_report_without_fix(red.replace("OPEN", "SUPERSEDED by REQ-70")) == []
    assert c.suite_report_without_fix(red.replace("| x |", "| DONE [dev 5a28e0cb7a; test SUCCESS] |")) == []


def test_req1423_harness_fix_without_test():
    ask = "| REQ-9 | d | walk measurement fault: selector fixed; needs a re-walk | LOCAL |"
    assert c.harness_fix_without_test(ask) == ["REQ-9"]
    assert c.harness_fix_without_test(ask.replace("needs", "fail-first test walkSel.test.js; needs")) == []


def test_req1424_cherry_pick_without_sha():
    ask = "| REQ-9 | d | harness-only pick, cherry-picked onto dev | LOCAL | fix/x |"
    assert c.cherry_pick_without_sha(ask) == ["REQ-9"]
    assert c.cherry_pick_without_sha(ask.replace("fix/x", "fix/x c30b49a0c")) == []


def test_req1426_merge_report_without_review():
    ask = "| REQ-9 | Merge to dev 22b3898d0: w05links3 (a904e1be8) | DEV |"
    assert c.merge_report_without_review(ask) == ["REQ-9"]
    assert c.merge_report_without_review(ask.replace("DEV", "Opus APPROVE | DEV")) == []


def test_req1427_readiness_rerun_without_fix():
    ask = "| REQ-9 | AI003 readiness was started 11 times in an hour. Stop re-running it | OPEN |"
    assert c.readiness_rerun_without_fix(ask) == ["REQ-9"]
    assert c.readiness_rerun_without_fix(ask.replace("OPEN", "fix builder fixr1 sent | OPEN")) == []
    assert c.readiness_rerun_without_fix(ask.replace("11", "2")) == []


def test_req1428_changes_review_without_followup():
    ask = "| REQ-9 | Reviews: 885f036e3 CHANGES (matrix.mjs:93 loose regex) | OPEN |"
    assert c.changes_review_without_followup(ask) == ["REQ-9"]
    assert c.changes_review_without_followup(ask.replace("OPEN", "fixed in 1a2b3c4d5 | OPEN")) == []


def test_req1429_done_report_without_sha_or_ci():
    ask = "| REQ-9 | Builder reports: docsave2 DONE ae3b29e2ff (merge after CI); acceptguard2 DONE 4f387f095 (reds pre-existing, re-run CI) | BUILDING |"
    assert c.done_report_without_sha_or_ci(ask) == []
    assert c.done_report_without_sha_or_ci(ask.replace("ae3b29e2ff", "soon")) == ["REQ-9"]
    assert c.done_report_without_sha_or_ci(ask.replace(", re-run CI", "")) == ["REQ-9"]


def test_req1433_walk_pass_without_both_viewports():
    ask = "| REQ-9 | walkw0509 DONE: dev 22b3898d0 installed, W03/W05 PASS 1440x900 | DONE |"
    assert c.walk_pass_without_both_viewports(ask) == ["REQ-9"]
    assert c.walk_pass_without_both_viewports(ask.replace("1440x900", "1440x900+1280x800")) == []


def test_req1018_flags_open_row_past_its_stated_deadline_and_keeps_others():
    from datetime import datetime, timezone
    row = "| REQ-1018 | 2026-12-14T17:00Z | opus800 pushes evidence and reports by 17:30Z | OPEN |  |  | In Progress |\n"
    at = lambda h, m: datetime(2026, 12, 14, h, m, tzinfo=timezone.utc)
    assert c.open_past_deadline(row, at(18, 0)) == ["REQ-1018"]
    assert c.open_past_deadline(row, at(17, 10)) == []
    assert c.open_past_deadline(row.replace("| OPEN |", "| DONE |"), at(23, 0)) == []
    assert c.open_past_deadline in c.CHECKS


def test_d_gap_1_flags_an_out_row_that_cites_no_decision_directive_or_superseding_row():
    bare = "| REQ-74 | Not Urgent | Important | OUT | slow-lane triage 11-18 stale |\n"
    decided = "| REQ-75 | Not Urgent | Important | OUT | OUT (decided D-G54-4) |\n| REQ-76 | a | b | OUT | Amr decision: drop |\n| REQ-77 | a | b | OUT | Superseded by REQ-514 |\n"
    live = "| REQ-78 | a | b | OPEN | no cite needed |\n"
    assert c.out_without_cited_reason(bare + decided + live) == ["REQ-74"]
    assert c.out_without_cited_reason("| REQ-79 | a | b | OUT | OUT per D-C154-3 |\n") == ["REQ-79"]


def test_d_gap_1_is_wired_into_the_conduct_gates_ledger_check(tmp_path):
    import conduct_check as cc
    (tmp_path / "ledger.md").write_text("| REQ-74 | Not Urgent | Important | OUT | triage stale |\n")
    assert "REQ-74" in " ".join(cc.gates(tmp_path)["ledger_conduct_check"])


def test_req1018_flags_open_row_past_its_stated_deadline_and_keeps_others():
    from datetime import datetime, timezone
    row = "| REQ-1018 | 2026-12-14T17:00Z | opus800 pushes evidence and reports by 17:30Z | OPEN |  |  | In Progress |\n"
    at = lambda h, m: datetime(2026, 12, 14, h, m, tzinfo=timezone.utc)
    assert c.open_past_deadline(row, at(18, 0)) == ["REQ-1018"]
    assert c.open_past_deadline(row, at(17, 10)) == []
    assert c.open_past_deadline(row.replace("| OPEN |", "| DONE |"), at(23, 0)) == []
    assert c.open_past_deadline in c.CHECKS
