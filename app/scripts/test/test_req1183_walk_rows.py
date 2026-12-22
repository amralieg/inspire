import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1183_the_defaults_and_hash_checks_and_four_screens_at_1440_are_required(tmp_path):
    rows = [["defaults_endpoint", "any", "PASS"], ["review", "1440x900", "PASS"], ["build", "1440x900", "FAIL"]]
    assert cc.walk_REQ1183(rows) == [("asset_hash", "not_walked_any"), ("build", "not_walked_1440x900"), ("build_next", "not_walked_1440x900"), ("drawer", "not_walked_1440x900")]
    f = tmp_path / "r.tsv"
    f.write_text("review\t1440x900\tPASS\n")
    assert cc.main(["x", "walk_REQ1183", str(f)]) == 1


def test_REQ1183_every_required_check_passing_passes():
    rows = [[i, "any", "PASS"] for i in ("defaults_endpoint", "asset_hash")] + [[i, "1440x900", "PASS"] for i in ("review", "build", "build_next", "drawer")]
    assert cc.walk_REQ1183(rows) == []
