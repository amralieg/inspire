import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import builder_count_problem


class Req1001(unittest.TestCase):
    def test_flags_any_count_other_than_six(self):
        self.assertEqual(builder_count_problem(5), ["builders 5, must stay at 6"])
        self.assertEqual(builder_count_problem(6), [])
