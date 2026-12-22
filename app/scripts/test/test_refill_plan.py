import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from refill_plan import refill_plan


class RefillPlan(unittest.TestCase):
    def test_close_finished_then_dispatch_up_to_target(self):
        self.assertEqual(refill_plan(["a", "b"], 14, 14), {"close": ["a", "b"], "dispatch": 2})
        self.assertEqual(refill_plan([], 14, 14), {"close": [], "dispatch": 0})
