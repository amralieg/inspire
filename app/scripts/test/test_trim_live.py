import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from trim_live import trim_live


class TrimLive(unittest.TestCase):
    def test_close_excess_newest_first_skipping_protected(self):
        live = ["a", "b", "c", "d"]
        self.assertEqual(trim_live(live, 2), ["d", "c"])
        self.assertEqual(trim_live(live, 3, protected=("d",)), ["c"])
        self.assertEqual(trim_live(live, 4), [])
