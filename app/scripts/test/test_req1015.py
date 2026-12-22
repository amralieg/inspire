import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import sweep_size_problem


class Req1015(unittest.TestCase):
    def test_flags_a_sweep_summary_over_one_kb(self):
        self.assertEqual(sweep_size_problem("x" * 1025), ["sweep summary over 1024 bytes"])
        self.assertEqual(sweep_size_problem("x" * 1024), [])
