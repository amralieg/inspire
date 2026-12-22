import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import unswept


class Req1016(unittest.TestCase):
    def test_lists_live_builders_the_sweep_missed(self):
        self.assertEqual(unswept(["a", "b", "c"], ["a"]), ["b", "c"])
