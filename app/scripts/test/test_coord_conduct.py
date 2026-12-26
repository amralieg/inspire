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
