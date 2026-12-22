import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as cc


class Opus(unittest.TestCase):
    # REQ-0878: Opus spend is at most $8 an hour.
    def test_over_cap_flagged(self):
        self.assertTrue(cc.opus_over_cap(15.87))

    def test_at_cap_passes(self):
        self.assertFalse(cc.opus_over_cap(8.0))


class Cutoff(unittest.TestCase):
    # REQ-0880: the M1 compare result is posted by the hard cutoff (HH:MM, same day).
    def test_unposted_or_late_flagged(self):
        self.assertTrue(cc.cutoff_missed(None, "18:00"))
        self.assertTrue(cc.cutoff_missed("18:05", "18:00"))

    def test_on_time_passes(self):
        self.assertFalse(cc.cutoff_missed("17:58", "18:00"))
