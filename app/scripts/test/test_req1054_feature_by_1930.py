import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1054_no_feature_done_with_a_req_id_by_1930_is_flagged(tmp_path):
    rows = [["feature", "REQ-1", "DEV", "19:00"], ["feature", "REQ-2", "DONE", "19:40"], ["feature", "notes", "DONE", "19:00"]]
    assert cc.feature_1930(rows) == [("feature", "no_feature_done_by_19:30")]
    f = tmp_path / "r.tsv"
    f.write_text("feature\tREQ-1\tDEV\t19:00\n")
    assert cc.main(["x", "feature_1930", str(f)]) == 1


def test_REQ1054_one_feature_done_by_1930_passes(tmp_path):
    assert cc.feature_1930([["feature", "REQ-3", "DONE", "19:20"]]) == []
    f = tmp_path / "r.tsv"
    f.write_text("feature\tREQ-3\tDONE\t19:20\n")
    assert cc.main(["x", "feature_1930", str(f)]) == 0
