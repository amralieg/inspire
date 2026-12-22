import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from live_report import live_report


class LiveReport(unittest.TestCase):
    def test_report_line_names_live_target_and_closed(self):
        self.assertEqual(live_report(14, 14, []), "14/14 live, none closed")
        self.assertEqual(live_report(11, 14, ["a", "b", "c"]), "11/14 live, 3 closed")
