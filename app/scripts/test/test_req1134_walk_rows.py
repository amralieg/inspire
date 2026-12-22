import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1134_req038_and_the_wizard_rows_must_pass_at_both_viewports(tmp_path):
    rows = [["REQ-038", "1440x900", "PASS"], ["REQ-038", "1280x800", "PASS"], ["wizard_rows", "1440x900", "PASS"]]
    assert cc.walk_REQ1134(rows) == [("wizard_rows", "not_walked_1280x800")]
    f = tmp_path / "r.tsv"
    f.write_text("REQ-038\t1440x900\tPASS\n")
    assert cc.main(["x", "walk_REQ1134", str(f)]) == 1


def test_REQ1134_everything_passing_at_both_viewports_passes():
    rows = [[i, v, "PASS"] for i in ("REQ-038", "wizard_rows") for v in cc.BOTH]
    assert cc.walk_REQ1134(rows) == []
