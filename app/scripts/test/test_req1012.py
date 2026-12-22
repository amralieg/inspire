import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import compare_clean_pending


class Req1012(unittest.TestCase):
    def test_lists_branches_clean_against_dev_still_unmerged(self):
        self.assertEqual(compare_clean_pending(["x", "y", "z"], ["x", "y"], ["y"]), ["x"])
