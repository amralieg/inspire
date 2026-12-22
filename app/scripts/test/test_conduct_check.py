import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as cc


class Idle(unittest.TestCase):
    def test_flags_open_idle(self):
        d = {"limit_min": 10, "sessions": [{"id": "b1", "state": "idle", "idle_min": 52}]}
        self.assertEqual(cc.RULES["idle"](d), ["idle-open b1 52m"])

    def test_keeps_closed_or_busy(self):
        d = {"limit_min": 10, "sessions": [{"id": "b1", "state": "idle", "idle_min": 52, "closed": True},
                                           {"id": "b2", "state": "running", "idle_min": 99}]}
        self.assertEqual(cc.RULES["idle"](d), [])


class Merge(unittest.TestCase):
    def test_flags_missed_deadline_without_reason(self):
        d = {"now": 100, "lanes": [{"id": "L1", "due": 50}]}
        self.assertEqual(cc.RULES["merge"](d), ["merge-overdue L1"])

    def test_keeps_merged_reasoned_or_future(self):
        d = {"now": 100, "lanes": [{"id": "a", "due": 50, "merged": True}, {"id": "b", "due": 50, "reason": "blocked"},
                                   {"id": "c", "due": 150}]}
        self.assertEqual(cc.RULES["merge"](d), [])
