import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import slot_cap_problem


class DSL13(unittest.TestCase):
    def test_four_shared_slots_are_over_the_cap_of_three(self):
        self.assertEqual(slot_cap_problem(4), ["4 shared test slots, cap is 3"])
        self.assertEqual(slot_cap_problem(8), ["8 shared test slots, cap is 3"])

    def test_three_or_fewer_pass(self):
        self.assertEqual(slot_cap_problem(3), [])
        self.assertEqual(slot_cap_problem(0), [])
