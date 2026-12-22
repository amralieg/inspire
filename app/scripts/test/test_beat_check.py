import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from beat_check import missing


class BeatCheck(unittest.TestCase):
    # REQ-0811: every beat carries the ETA from the measured rate, the measured disk and the family burn including builders.
    def test_beat_without_eta_disk_or_burn_is_flagged(self):
        self.assertEqual(missing("rows closed 3 of 40"), ["ETA", "measured disk", "burn including builders"])
        self.assertEqual(missing("ETA 04:10Z from 2.1 rows/h; burn $12/h"), ["measured disk"])

    def test_complete_beat_passes(self):
        self.assertEqual(missing("ETA 04:10Z from 2.1 rows/h; disk 61% used; burn $12/h incl builders"), [])


if __name__ == "__main__":
    unittest.main()
