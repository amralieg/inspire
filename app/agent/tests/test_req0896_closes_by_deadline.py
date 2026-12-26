import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts"))

import coordinator_check as cc



def test_REQ0896_fewer_than_three_dev_closes_with_id_and_sha_by_0230_are_flagged():
    rows = [["REQ-1", "abc1234", "01:10", "dev"], ["REQ-2", "", "01:20", "dev"], ["REQ-3", "def5678", "03:00", "dev"], ["notes", "abc1234", "01:00", "dev"]]
    assert cc.closes_by_deadline(rows, "02:30") == [("closes", "closed_by_02:30=1_under_3")]


def test_REQ0896_three_closes_with_id_and_sha_by_0230_pass():
    rows = [[f"REQ-{i}", f"abc123{i}", "02:00", "dev"] for i in range(3)]
    assert cc.closes_by_deadline(rows, "02:30") == []
    assert cc.deadline_check(rows) == []
