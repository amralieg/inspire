import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1060_a_dev_red_not_merged_under_req1011_and_an_unquoted_failure_are_flagged(tmp_path):
    rows = [["fix616d", "yes", "waiting"], ["fix9", "no", "quote:"], ["fix8", "no", "held"]]
    assert cc.red_decision(rows) == [("fix616d", "dev_red_not_merged_under_REQ-1011"), ("fix9", "failure_not_quoted"), ("fix8", "failure_not_quoted")]
    f = tmp_path / "r.tsv"
    f.write_text("fix616d\tyes\twaiting\n")
    assert cc.main(["x", "red_decision", str(f)]) == 1


def test_REQ1060_a_merge_under_req1011_or_a_quoted_failure_passes(tmp_path):
    rows = [["fix616d", "yes", "merged:REQ-1011"], ["fix9", "no", "quote:frontend_37 expected 3 got 2"]]
    assert cc.red_decision(rows) == []
    f = tmp_path / "r.tsv"
    f.write_text("fix9\tno\tquote:frontend_37 failed\n")
    assert cc.main(["x", "red_decision", str(f)]) == 0
