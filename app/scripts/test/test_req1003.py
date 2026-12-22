import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_ops import unacted_reports


class Req1003(unittest.TestCase):
    def test_lists_done_or_blocked_builders_without_action(self):
        self.assertEqual(unacted_reports({"a": "DONE", "b": "BLOCKED", "c": "RUN"}, ["a"]), ["b"])
