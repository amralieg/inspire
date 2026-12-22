import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import unmerged_clean


class Req1006(unittest.TestCase):
    def test_lists_done_clean_branches_not_merged_or_without_ls_remote_evidence(self):
        bs = [{"name": "a", "done": True, "ci_clean": True}, {"name": "b", "done": True, "ci_clean": False}, {"name": "c", "done": True, "ci_clean": True}]
        got = unmerged_clean(bs, ["c"], ["c"])
        self.assertEqual([b["name"] for b in got], ["a"])
