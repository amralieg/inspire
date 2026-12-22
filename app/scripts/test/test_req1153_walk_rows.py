import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1153_the_build_wizard_at_both_viewports_and_a_built_mvp_are_required(tmp_path):
    rows = [["build_wizard", "1440x900", "PASS"], ["mvp_built", "any", "FAIL"]]
    assert cc.walk_REQ1153(rows) == [("build_wizard", "not_walked_1280x800"), ("mvp_built", "not_walked_any")]
    f = tmp_path / "r.tsv"
    f.write_text("mvp_built\tany\tFAIL\n")
    assert cc.main(["x", "walk_REQ1153", str(f)]) == 1


def test_REQ1153_wizard_at_both_viewports_and_a_built_mvp_pass():
    rows = [["build_wizard", v, "PASS"] for v in cc.BOTH] + [["mvp_built", "any", "PASS"]]
    assert cc.walk_REQ1153(rows) == []
