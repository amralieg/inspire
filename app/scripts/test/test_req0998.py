import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import sweep_actions


class Req0998(unittest.TestCase):
    def test_only_done_blocked_and_stalled_need_action(self):
        got = sweep_actions([{"name": "a", "status": "DONE"}, {"name": "b", "status": "RUN"}, {"name": "c", "status": "STALL"}])
        self.assertEqual(got, {"a": "DONE", "c": "STALL"})
