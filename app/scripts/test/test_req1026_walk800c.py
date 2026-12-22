import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1026_walk800c_must_report_done_or_a_replanned_blocked_by_1745(tmp_path):
    assert cc.walk800c_report([]) == [("walk800c", "no_done_or_blocked_report_by_17:45")]
    assert cc.walk800c_report([["walk800c", "DONE", "17:50"]]) == [("walk800c", "no_done_or_blocked_report_by_17:45")]
    assert cc.walk800c_report([["walk800c", "BLOCKED", "17:40", "2", "", "18:30"]]) == [("walk800c", "blocked_without_rows_left_cause_or_new_due")]
    f = tmp_path / "r.tsv"
    f.write_text("walk800c\tBLOCKED\t17:40\n")
    assert cc.main(["x", "walk800c_report", str(f)]) == 1


def test_REQ1026_done_or_blocked_with_rows_cause_and_new_due_passes(tmp_path):
    assert cc.walk800c_report([["walk800c", "DONE", "17:44"]]) == []
    f = tmp_path / "r.tsv"
    f.write_text("walk800c\tBLOCKED\t17:40\t2\tno_build\t18:30\n")
    assert cc.main(["x", "walk800c_report", str(f)]) == 0
