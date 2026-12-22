import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as cc


class Opus(unittest.TestCase):
    # REQ-0878: Opus spend is at most $8 an hour.
    def test_over_cap_flagged(self):
        self.assertTrue(cc.opus_over_cap(15.87))

    def test_at_cap_passes(self):
        self.assertFalse(cc.opus_over_cap(8.0))
