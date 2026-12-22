import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import stalled_sessions


class Req1098(unittest.TestCase):
    def test_only_a_live_session_silent_past_the_limit_is_stalled(self):
        sessions = [{"name": "a", "state": "live", "last_output": 0}, {"name": "b", "state": "live", "last_output": 1700}, {"name": "c", "state": "idle", "last_output": 0}]
        self.assertEqual(stalled_sessions(sessions, 1800), ["a"])
