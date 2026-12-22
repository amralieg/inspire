import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from selfwake_sweep import sweep_actions


class SelfwakeSweep(unittest.TestCase):
    def test_done_and_blocked_get_an_action_running_does_not(self):
        got = sweep_actions({"a": "DONE", "b": "BLOCKED", "c": "RUNNING"})
        self.assertEqual(got, {"a": "act-done", "b": "act-blocked"})


class NeverPause(unittest.TestCase):
    def test_pause_is_dropped_from_every_sweep(self):
        from selfwake_sweep import never_pause
        self.assertEqual(never_pause({"a": "pause", "b": "act-done"}), {"b": "act-done"})


class Stalled(unittest.TestCase):
    def test_builders_idle_past_the_limit_are_stalled(self):
        from selfwake_sweep import stalled
        self.assertEqual(stalled({"a": 0, "b": 90}, 100, 60), ["a"])
