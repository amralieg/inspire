import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_row_check import check

TODAY = datetime.date(2026, 12, 20)


def ledger(text, state="BUILDING", date="2026-12-16"):
    return f"| REQ-1188 | {date} | {text} | {state} | In Progress |\n"


class InstallerWaitOpen(unittest.TestCase):
    def names(self, text, **kw):
        return [n for _, n in check(ledger(text, **kw), TODAY)]

    def test_req_1188_installer_wait_past_a_day_is_flagged(self):
        self.assertIn("installer-wait-open", self.names("walk WAITING on installer run r1"))

    def test_req_1188_must_keep_fresh_done_or_no_installer(self):
        self.assertNotIn("installer-wait-open", self.names("walk WAITING on installer run r1", date="2026-12-20"))
        self.assertNotIn("installer-wait-open", self.names("walk WAITING on installer run r1", state="DONE"))
        self.assertNotIn("installer-wait-open", self.names("walk WAITING on a build"))


if __name__ == "__main__":
    unittest.main()
