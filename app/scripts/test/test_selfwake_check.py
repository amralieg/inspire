import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import selfwake_check


class SelfwakeCheck(unittest.TestCase):
    def test_a_gap_over_the_limit_is_flagged(self):
        self.assertEqual(len(selfwake_check.violations(["2026-12-14T04:09Z", "2026-12-14T04:19Z", "2026-12-14T04:50Z"], 15)), 1)

    def test_steady_sweeps_pass(self):
        self.assertEqual(selfwake_check.violations(["2026-12-14T04:09Z", "2026-12-14T04:19Z", "2026-12-14T04:29Z"], 15), [])

    def test_a_missing_sweep_up_to_now_is_flagged(self):
        self.assertTrue(selfwake_check.violations(["2026-12-14T04:09Z"], 15, "2026-12-14T05:00Z"))


if __name__ == "__main__":
    unittest.main()
