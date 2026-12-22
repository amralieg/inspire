import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1155_each_of_the_five_rows_must_pass_at_both_viewports(tmp_path):
    rows = [[f"REQ-{n}", v, "PASS"] for n in ("008", "057", "058", "064") for v in cc.BOTH]
    assert cc.walk_REQ1155(rows) == [("REQ-069", "not_walked_1440x900"), ("REQ-069", "not_walked_1280x800")]
    f = tmp_path / "r.tsv"
    f.write_text("REQ-008\t1440x900\tPASS\n")
    assert cc.main(["x", "walk_REQ1155", str(f)]) == 1


def test_REQ1155_all_five_rows_passing_at_both_viewports_pass():
    rows = [[f"REQ-{n}", v, "PASS"] for n in ("008", "057", "058", "064", "069") for v in cc.BOTH]
    assert cc.walk_REQ1155(rows) == []
