import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import stallcheck_summary


class Req1104(unittest.TestCase):
    def test_summary_counts_live_names_stalled_and_lists_idle(self):
        sessions = [{"name": "a", "state": "live", "last_output": 0}, {"name": "b", "state": "live", "last_output": 1700}, {"name": "c", "state": "idle", "last_output": 0}]
        self.assertEqual(stallcheck_summary(sessions, 1800), {"live": 2, "stalled": ["a"], "idle": ["c"]})
