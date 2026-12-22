import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from merge_ready import merge_ready


class MergeReady(unittest.TestCase):
    def test_only_branches_with_clean_ci_merge(self):
        got = merge_ready(["grantfix", "valnodata", "upg9"], {"grantfix": True, "upg9": True, "valnodata": False})
        self.assertEqual(got, ["grantfix", "upg9"])
