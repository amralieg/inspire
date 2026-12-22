import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import unchanged_since


class Req1118(unittest.TestCase):
    def test_sessions_whose_last_output_did_not_move_between_checks_are_listed(self):
        self.assertEqual(unchanged_since({"a": 5, "b": 7}, {"a": 5, "b": 9, "c": 1}), ["a"])
