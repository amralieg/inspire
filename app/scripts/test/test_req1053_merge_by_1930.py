import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

import coordinator_check as cc


def test_REQ1053_no_merge_with_a_full_remote_sha_by_1930_is_flagged(tmp_path):
    late = [["merge", "a" * 40, "19:45"], ["merge", "abc1234", "19:00"]]
    assert cc.merge_1930(late) == [("merge", "no_clean_merge_with_ls_remote_sha_by_19:30")]
    f = tmp_path / "r.tsv"
    f.write_text("merge\tabc1234\t19:00\n")
    assert cc.main(["x", "merge_1930", str(f)]) == 1


def test_REQ1053_one_merge_with_a_full_remote_sha_by_1930_passes(tmp_path):
    assert cc.merge_1930([["merge", "b" * 40, "19:10"]]) == []
    f = tmp_path / "r.tsv"
    f.write_text("merge\t" + "b" * 40 + "\t19:10\n")
    assert cc.main(["x", "merge_1930", str(f)]) == 0
