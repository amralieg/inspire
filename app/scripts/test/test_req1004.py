import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import sweep_overdue


class Req1004(unittest.TestCase):
    def test_flags_a_sweep_older_than_its_period(self):
        self.assertTrue(sweep_overdue(0, 601))
        self.assertFalse(sweep_overdue(0, 600))
