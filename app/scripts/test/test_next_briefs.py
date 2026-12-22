import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from next_briefs import next_briefs


class NextBriefs(unittest.TestCase):
    def test_pick_undispatched_briefs_in_order_up_to_free_slots(self):
        self.assertEqual(next_briefs(["b1", "b2", "b3"], ["b1"], 1), ["b2"])
        self.assertEqual(next_briefs(["b1", "b2"], [], 5), ["b1", "b2"])
        self.assertEqual(next_briefs(["b1"], [], 0), [])
