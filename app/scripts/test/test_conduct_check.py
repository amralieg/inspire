import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from conduct_check import check

NOW = "2026-12-14T11:05:00Z"


class ConductCheck(unittest.TestCase):
    def test_req0927_a_row_past_its_due_time_is_flagged(self):
        beat = {"now": NOW, "milestones": [{"id": "REQ-608", "due": "2026-12-14T11:00:00Z"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("REQ-608", check(beat)[0])

    def test_req0927_done_blocked_or_not_yet_due_rows_pass(self):
        beat = {"now": NOW, "milestones": [
            {"id": "A", "due": "2026-12-14T11:00:00Z", "done": True},
            {"id": "B", "due": "2026-12-14T11:00:00Z", "blocker": "CI queue"},
            {"id": "C", "due": "2026-12-14T12:00:00Z"}]}
        self.assertEqual(check(beat), [])
