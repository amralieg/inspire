import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import walk_brief_problem


class Req1013(unittest.TestCase):
    def test_flags_a_walk_brief_without_partial_evidence_push(self):
        self.assertEqual(len(walk_brief_problem("walk all rows")), 1)
        self.assertEqual(walk_brief_problem("Push partial evidence after each row"), [])
