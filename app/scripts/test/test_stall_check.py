import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from stall_check import violations


class StallCheck(unittest.TestCase):
    # REQ-1132 REQ-1127: an idle or silent builder and a finished one left open are flagged; a busy one is not.
    def test_idle_silent_and_unclosed_are_flagged(self):
        got = violations([
            {"name": "a", "state": "IDLE", "quiet_minutes": 18},
            {"name": "b", "state": "WORKING", "quiet_minutes": 27},
            {"name": "c", "state": "DONE", "closed": False},
        ])
        self.assertEqual(len(got), 3)

    def test_healthy_sessions_pass(self):
        self.assertEqual(violations([
            {"name": "a", "state": "WORKING", "quiet_minutes": 5},
            {"name": "b", "state": "DONE", "closed": True},
            {"name": "c", "state": "IDLE", "quiet_minutes": 3},
        ]), [])


if __name__ == "__main__":
    unittest.main()
