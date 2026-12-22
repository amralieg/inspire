import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1152_unreadable_tables_named_and_walk593a_at_both_viewports_are_required(tmp_path):
    rows = [["walk593a", "1440x900", "PASS"]]
    assert cc.walk_REQ1152(rows) == [("unreadable_tables_named", "not_walked_any"), ("walk593a", "not_walked_1280x800")]
    f = tmp_path / "r.tsv"
    f.write_text("walk593a\t1440x900\tPASS\n")
    assert cc.main(["x", "walk_REQ1152", str(f)]) == 1


def test_REQ1152_named_tables_and_both_viewports_pass():
    rows = [["unreadable_tables_named", "any", "PASS"]] + [["walk593a", v, "PASS"] for v in cc.BOTH]
    assert cc.walk_REQ1152(rows) == []
