import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc



def test_REQ0846_a_lane_whose_ci_passed_and_is_not_merged_is_flagged():
    assert cc.green_unmerged([["docsinfo", "ci=pass", ""]]) == [("docsinfo", "green_not_merged")]


def test_REQ0846_a_merged_lane_and_a_lane_whose_ci_failed_pass():
    assert cc.green_unmerged([["docsinfo", "ci=pass", "abc1234"], ["x", "ci=fail", ""]]) == []
