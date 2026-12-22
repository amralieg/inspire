import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1027_two_w11_slots_must_be_filled_with_work_and_no_builder_paused(tmp_path):
    rows = [["slot", "w11", "REQ-1"], ["slot", "w11", ""], ["w3", "paused"]]
    assert cc.idle_slots_filled(rows) == [("w11", "slots_filled_1_under_2"), ("w3", "builder_paused_or_stopped")]
    f = tmp_path / "r.tsv"
    f.write_text("slot\tw11\tREQ-1\n")
    assert cc.main(["x", "idle_slots_filled", str(f)]) == 1


def test_REQ1027_two_filled_w11_slots_and_no_pause_pass(tmp_path):
    f = tmp_path / "r.tsv"
    f.write_text("slot\tw11\tREQ-1\nslot\tw11\tREQ-2\nw3\tworking\n")
    assert cc.main(["x", "idle_slots_filled", str(f)]) == 0
