import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_due import walk_due_status


class WalkDue(unittest.TestCase):
    def test_walk_needs_an_owner_and_a_due_time(self):
        self.assertEqual(walk_due_status("", 10, 5), "NO OWNER")
        self.assertEqual(walk_due_status("o", 10, 11), "OVERDUE")
        self.assertEqual(walk_due_status("o", 10, 9), "ON TRACK")
