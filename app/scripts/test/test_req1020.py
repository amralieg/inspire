import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import seventh_builder_problem


class Req1020(unittest.TestCase):
    def test_flags_a_seventh_builder_and_burn_over_ceiling(self):
        self.assertEqual(seventh_builder_problem(7, 17), ["seventh builder", "burn 17/h over 16"])
        self.assertEqual(seventh_builder_problem(6, 16), [])
