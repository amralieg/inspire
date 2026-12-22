import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from handoff_check import handoff_ok


class HandoffCheck(unittest.TestCase):
    def test_ok_only_when_counts_match(self):
        self.assertEqual(handoff_ok({"live": 14, "open": 3}, {"live": 14, "open": 3}), "HANDOFF OK")
        self.assertEqual(handoff_ok({"live": 14}, {"live": 13}), "HANDOFF MISMATCH")
