import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1130_each_of_req024_065_048_must_pass_at_both_viewports(tmp_path):
    rows = [["REQ-024", "1440x900", "PASS"], ["REQ-024", "1280x800", "PASS"], ["REQ-065", "1440x900", "PASS"], ["REQ-048", "1440x900", "FAIL"], ["REQ-048", "1280x800", "PASS"]]
    assert cc.walk_REQ1130(rows) == [("REQ-065", "not_walked_1280x800"), ("REQ-048", "not_walked_1440x900")]
    f = tmp_path / "r.tsv"
    f.write_text("REQ-024\t1440x900\tPASS\n")
    assert cc.main(["x", "walk_REQ1130", str(f)]) == 1


def test_REQ1130_all_three_rows_passing_at_both_viewports_pass(tmp_path):
    rows = [[i, v, "PASS"] for i in ("REQ-024", "REQ-065", "REQ-048") for v in cc.BOTH]
    assert cc.walk_REQ1130(rows) == []
    f = tmp_path / "r.tsv"
    f.write_text("".join(f"{i}\t{v}\tPASS\n" for i, v, _ in rows))
    assert cc.main(["x", "walk_REQ1130", str(f)]) == 0
