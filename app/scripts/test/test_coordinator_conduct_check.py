import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import coordinator_conduct_check as cc


def test_a_merge_claim_must_quote_the_remote_sha(tmp_path):
    assert cc.merge_claims_without_sha(["merged py7env", "merged dev 971037cca (ls-remote)", "walk launched"]) == ["merged py7env"]
    f = tmp_path / "beat.txt"
    f.write_text("merged py7env\n")
    assert cc.main(["merges", str(f)]) == 1
    f.write_text("merged dev 971037cca (ls-remote)\n")
    assert cc.main(["merges", str(f)]) == 0


def test_a_changed_acceptance_check_needs_an_opus_ruling_id(tmp_path):
    import json
    items = [
        {"check": "R01 Open App link", "changed": True, "ruling": ""},
        {"check": "R02", "changed": True, "ruling": "Opus D-G46-9"},
        {"check": "R03", "changed": False},
    ]
    assert cc.unruled_check_changes(items) == ["R01 Open App link"]
    f = tmp_path / "checks.json"
    f.write_text(json.dumps(items))
    assert cc.main(["checks", str(f)]) == 1
    f.write_text(json.dumps(items[1:]))
    assert cc.main(["checks", str(f)]) == 0


def test_req1007_a_merged_forbidden_sha_and_a_missing_issue_row_are_flagged(tmp_path):
    assert len(cc.forbidden_merge_violations({"forbidden": ["4b60"], "merged": ["4b60"]})) == 2
    assert cc.forbidden_merge_violations({"forbidden": ["4b60"], "merged": ["aaa"], "issue_rows": ["4b60"]}) == []
    f = tmp_path / "state.json"
    f.write_text('{"forbidden": ["4b60"], "merged": ["4b60"]}')
    assert cc.main(["forbidden", str(f)]) == 1
    f.write_text('{"forbidden": ["4b60"], "merged": [], "issue_rows": ["4b60"]}')
    assert cc.main(["forbidden", str(f)]) == 0


def test_req1002_too_few_features_closed_with_no_reason_is_flagged():
    s = {"now": "2026-12-14T16:31Z", "features_due": "2026-12-14T16:30Z", "features_closed": 1}
    assert len(cc.features_closed_violations(s)) == 1
    assert cc.features_closed_violations({**s, "features_closed": 2}) == []
    assert cc.features_closed_violations({**s, "features_closed": 0, "reason_recorded": True}) == []


def test_req1005_a_required_gate_not_run_is_flagged():
    assert len(cc.gate_unrun({"gates": [{"name": "opus800", "required": True}, {"name": "x", "required": True, "run_at": "t"}]})) == 1


def test_req1006_req1012_a_clean_done_branch_unmerged_past_due_is_flagged(tmp_path):
    s = {"now": "2026-12-14T16:31Z", "branches": [
        {"name": "a", "done": True, "ci_clean": True, "due": "2026-12-14T16:30Z"},
        {"name": "b", "done": True, "ci_clean": True, "due": "2026-12-14T16:30Z", "merged": True},
        {"name": "c", "done": True, "ci_clean": True, "due": "2026-12-14T15:00Z", "merged": True, "ls_remote": "abc"}]}
    assert len(cc.merge_violations(s)) == 2
    assert cc.merge_violations({**s, "now": "2026-12-14T14:00Z"}) == []
    f = tmp_path / "state.json"
    f.write_text(json.dumps(s))
    assert cc.main(["state", str(f)]) == 1
    f.write_text('{"features_closed": 2}')
    assert cc.main(["state", str(f)]) == 0
