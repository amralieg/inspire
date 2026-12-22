import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from merge_verdict import merge_verdict


class MergeVerdict(unittest.TestCase):
    def test_merge_or_a_stated_reason(self):
        self.assertEqual(merge_verdict([]), "MERGE")
        self.assertEqual(merge_verdict(["x"]), "CANNOT MERGE: 1 new CI failures")
        self.assertEqual(merge_verdict(["x", "y"], ["missing notice", "layout"]), "CANNOT MERGE: missing notice; layout")
