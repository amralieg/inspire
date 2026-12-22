import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import closure_problem


class Req1002(unittest.TestCase):
    def test_flags_short_closes_without_recorded_reason(self):
        self.assertEqual(len(closure_problem(1, 10, 5, "")), 1)
        self.assertEqual(closure_problem(1, 10, 5, "why: CI red"), [])
        self.assertEqual(closure_problem(2, 10, 5, ""), [])
