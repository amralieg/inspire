import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ0845_a_lane_whose_ci_reports_new_zero_and_is_not_merged_is_flagged():
    assert cc.green_unmerged([["datastep", "new=0", ""], ["other", "new=0"]]) == [("datastep", "green_not_merged"), ("other", "green_not_merged")]


def test_REQ0845_a_merged_lane_and_a_lane_with_new_failures_pass():
    assert cc.green_unmerged([["datastep", "new=0", "abc1234"], ["late", "new=3", ""]]) == []
    assert cc.green_unmerged in cc.CHECKS.values()
