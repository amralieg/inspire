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


def test_req828_req072_conduct_check_runs_the_walk_guards_and_premerge_calls_them(tmp_path):
    f = tmp_path / "w.md"
    f.write_text("REQ-793 still 504\n")
    assert cc.main(["walkfail", str(f)]) == 1
    f.write_text("REQ-793 still 504; fix793 dispatched\n")
    assert cc.main(["walkfail", str(f)]) == 0
    f.write_text("# nothing\n")
    assert cc.main(["walkreport", str(f)]) == 1
    script = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "premerge-check.sh")).read()
    assert "coordinator_conduct_check.py walkfail" in script and "coordinator_conduct_check.py walkreport" in script
