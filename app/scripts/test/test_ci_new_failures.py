import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ci_new_failures import new_failures


class CiNewFailures(unittest.TestCase):
    def test_only_failures_absent_from_baseline_are_new(self):
        base = ["a::t1", "a::t2"]
        cur = ["a::t2", "b::t3", "c::t4"]
        self.assertEqual(new_failures(base, cur), ["b::t3", "c::t4"])
        self.assertEqual(new_failures(base, base), [])
