import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_row_check import check

TODAY = datetime.date(2026, 12, 20)


def names(rid, text):
    return [n for _, n in check(f"| {rid} | 2026-12-15 | {text} | BUILDING | In Progress |\n", TODAY)]


class WalkRowCheckRelays(unittest.TestCase):
    def test_1206_install_wait_and_unwalked_pair_flagged(self):
        got = names("REQ-1206", "Relay walkf585 WAITING install <id> (REQ-585/620 not walked)")
        self.assertIn("walk-waiting-past-age", got)
        self.assertIn("walk-rows-not-walked", got)

    def test_1207_row_range_wait_flagged(self):
        self.assertIn("walk-waiting-past-age", names("REQ-1207", "Relay walk078b WAITING walk <id> (rows R01-R09 both viewports)"))

    def test_1211_discover_wait_flagged(self):
        self.assertIn("walk-waiting-past-age", names("REQ-1211", "walkf608 relay: R01 PASS; R02 WAITING Discover <id>"))

    def test_1214_generated_app_wait_flagged(self):
        self.assertIn("walk-waiting-past-age", names("REQ-1214", "walk527 relay: REQ-527/543 walk <id> WAITING on generated App"))

    def test_1150_not_yet_walked_rows_flagged(self):
        self.assertIn("walk-rows-not-walked", names("REQ-1150", "walkrun4 report: WAITING <id> ... REQ-024/065/048 not yet walked"))

    def test_fresh_relay_not_flagged(self):
        self.assertEqual(check("| REQ-1207 | 2026-12-20 | walk WAITING | BUILDING | x |\n", TODAY), [])


if __name__ == "__main__":
    unittest.main()
