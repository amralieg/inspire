import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import handover_problems


class Req1115(unittest.TestCase):
    def test_a_handover_needs_ack_matching_counts_and_no_old_crons(self):
        self.assertEqual(handover_problems(True, {"open": 3}, {"open": 3}, []), [])
        self.assertEqual(handover_problems(False, {"open": 3}, {"open": 2}, ["c1"]), ["no GO ACK", "HANDOFF counts differ", "old crons not deleted"])
