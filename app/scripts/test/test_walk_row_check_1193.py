import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_row_check import check

TODAY = datetime.date(2026, 12, 20)


def ledger(rid, text, state="BUILDING", date="2026-12-16"):
    return f"| {rid} | {date} | {text} | {state} | In Progress |\n"


class WalkRowCheck1193(unittest.TestCase):
    def names(self, text):
        return [n for _, n in check(text, TODAY)]

    def test_close_issue_awaits_ci_flagged_and_kept(self):
        self.assertIn("close-issue-awaits-ci", self.names(ledger("REQ-1193", 'close the issue when dev CI is green')))
        self.assertNotIn("close-issue-awaits-ci", self.names(ledger("REQ-1193", 'issue closed after CI')))
        self.assertNotIn("close-issue-awaits-ci", self.names(ledger("REQ-1193", 'close the issue when dev CI is green', state="DONE")))


if __name__ == "__main__":
    unittest.main()
