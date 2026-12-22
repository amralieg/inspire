import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ledger_counts import issue_counts


class LedgerCounts(unittest.TestCase):
    # REQ-0858: lowercase "issue" rows were skipped, so Critical and High were under-reported.
    def test_lowercase_and_uppercase_class_both_counted(self):
        rows = [
            {"class": "issue", "severity": "Critical"},
            {"class": "ISSUE", "severity": "High"},
            {"class": "Issue", "severity": "high"},
            {"class": "feature", "severity": "High"},
        ]
        got = issue_counts(rows)
        self.assertEqual((got["Critical"], got["High"], got["Medium"]), (1, 2, 0))
