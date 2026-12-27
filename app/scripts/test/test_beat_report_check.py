import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import beat_report_check


class BeatReport(unittest.TestCase):
    def test_good(self):
        self.assertEqual(beat_report_check.violations("beat 02:35Z rate 4 rows/h ETA 3.5h, disk 61% free, family burn $12/h incl builders\nnote other\n"), [])

    def test_bad(self):
        for line, miss in [("beat 02:35Z rate 4 rows/h, disk 61% free, burn $12/h", "ETA"),
                           ("beat 02:35Z rate 4 rows/h ETA 3.5h, burn $12/h", "disk"),
                           ("beat 02:35Z rate 4 rows/h ETA 3.5h, disk 61%", "burn")]:
            found = beat_report_check.violations(line + "\n")
            self.assertEqual(len(found), 1)
            self.assertIn(miss, found[0][1])


if __name__ == "__main__":
    unittest.main()
