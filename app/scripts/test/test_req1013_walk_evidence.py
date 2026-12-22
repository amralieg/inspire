import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1013_every_walk_row_pushes_evidence_and_a_pass_row_flips_its_feature_to_done(tmp_path):
    rows = [["R1", "PASS", "abc1234", "DONE"], ["R2", "PASS", "-", "OPEN"], ["R3", "FAIL", "def5678", "OPEN"]]
    assert cc.walk_evidence_pushed(rows) == [("R2", "row_evidence_not_pushed"), ("R2", "pass_row_feature_not_done")]
    f = tmp_path / "r.tsv"
    f.write_text("R2\tPASS\t-\tOPEN\n")
    assert cc.main(["x", "walk_evidence_pushed", str(f)]) == 1


def test_REQ1013_pushed_rows_with_passing_features_done_pass(tmp_path):
    f = tmp_path / "r.tsv"
    f.write_text("R1\tPASS\tabc1234\tDONE\nR3\tFAIL\tdef5678\tOPEN\n")
    assert cc.main(["x", "walk_evidence_pushed", str(f)]) == 0
