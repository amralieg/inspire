import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import sweep_call_problem


class Req0999(unittest.TestCase):
    def test_flags_a_sweep_not_done_in_one_scout_call(self):
        self.assertEqual(sweep_call_problem(3), ["sweep used 3 scout calls, must use 1"])
        self.assertEqual(sweep_call_problem(1), [])
