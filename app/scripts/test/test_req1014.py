import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import refill_pick, burn_problem


class Req1014(unittest.TestCase):
    def test_refill_picks_fewest_minutes_and_burn_is_capped(self):
        self.assertEqual(refill_pick([{"name": "a", "minutes_to_done": 30}, {"name": "b", "minutes_to_done": 5}]), "b")
        self.assertEqual(burn_problem(17, 7), ["burn 17/h over 16", "7 builders over 6"])
        self.assertEqual(burn_problem(15, 6), [])
