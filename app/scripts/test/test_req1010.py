import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import sweep_unacted_stalls


class Req1010(unittest.TestCase):
    def test_lists_stalled_builders_without_action(self):
        self.assertEqual(sweep_unacted_stalls(["a", "b"], ["a"]), ["b"])
