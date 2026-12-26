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


def test_req1282_flags_dev_ff_without_full_ci_beat_gap_and_unlogged_403(tmp_path):
    import json
    state = {
        "merge4green": [{"branch": "a", "ff_dev": True, "full_ci": False}, {"branch": "b", "ff_dev": True, "full_ci": True}],
        "beat_times": ["2026-12-15T10:00:00", "2026-12-15T10:20:00", "2026-12-15T11:00:00"],
        "non_admin_403s": [{"path": "/x", "logged": False}, {"path": "/y", "logged": True}],
    }
    assert len(cc.governor_07_violations(state)) == 3
    f = tmp_path / "s.json"
    f.write_text(json.dumps(state))
    assert cc.main(["governor07", str(f)]) == 1
    f.write_text(json.dumps({"beat_times": ["2026-12-15T10:00:00", "2026-12-15T10:30:00"]}))
    assert cc.main(["governor07", str(f)]) == 0
