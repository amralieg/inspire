import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import banned_merge_problem


class Req1007(unittest.TestCase):
    def test_flags_a_merge_of_a_banned_sha(self):
        self.assertEqual(banned_merge_problem(["4b60456f1aa", "abc1234"], ["4b60456f1"]), ["4b60456f1aa"])
        self.assertEqual(banned_merge_problem(["abc1234"], ["4b60456f1"]), [])
