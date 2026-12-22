import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import slot_shortfall


class Req1099(unittest.TestCase):
    def test_shortfall_counts_missing_slots_and_flags_a_missed_deadline(self):
        self.assertEqual(slot_shortfall(2, 5, 10, 20), {"to_start": 3, "overdue": False})
        self.assertEqual(slot_shortfall(2, 5, 30, 20), {"to_start": 3, "overdue": True})
        self.assertEqual(slot_shortfall(5, 5, 30, 20), {"to_start": 0, "overdue": False})
