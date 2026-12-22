import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc



def test_REQ0866_more_than_six_live_walks_across_profiles_are_flagged():
    walks = [[f"w{i}", "live", f"my-p{i % 4}"] for i in range(14)]
    assert cc.walk_cap(walks) == [("walks", "live_walks=14_over_6")]


def test_REQ0866_six_live_walks_and_ended_walks_pass():
    walks = [[f"w{i}", "live", "my-a"] for i in range(6)] + [[f"e{i}", "ended", "my-b"] for i in range(9)]
    assert cc.walk_cap(walks) == []
    assert cc.walk_cap in cc.CHECKS.values()
