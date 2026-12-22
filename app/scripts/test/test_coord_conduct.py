import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import coord_conduct


class Beat(unittest.TestCase):
    def test_beat_plus_merge_or_named_blocker(self):
        v = coord_conduct.beat_violation
        self.assertEqual(v(True, ["a"], ""), "")
        self.assertEqual(v(True, [], "run-9"), "")
        self.assertEqual(v(True, [], ""), "no merge and no blocking CI run named")
        self.assertEqual(v(False, ["a"], ""), "no beat posted")


class Followups(unittest.TestCase):
    def test_waiting_builder_needs_a_queued_followup(self):
        got = coord_conduct.missing_followups(["fix800c", "walk634t"], {"fix800c": ["fix800d"], "walk634t": []})
        self.assertEqual(got, ["walk634t"])


class Relay(unittest.TestCase):
    def test_done_report_must_be_relayed(self):
        self.assertEqual(coord_conduct.unrelayed_done(["walk527f", "x"], ["walk527f"]), ["x"])
