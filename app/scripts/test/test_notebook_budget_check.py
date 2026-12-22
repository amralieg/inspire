import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import notebook_budget_check as nb


class Budget(unittest.TestCase):
    def test_growth_over_budget_is_flagged(self):
        self.assertEqual(len(nb.violations(5_000_000, 5_150_000)), 1)

    def test_growth_within_budget_and_shrinking_pass(self):
        self.assertEqual(nb.violations(5_000_000, 5_090_000), [])
        self.assertEqual(nb.violations(5_000_000, 4_000_000), [])

    def test_freeze_blocks_any_growth_near_the_cap(self):
        self.assertEqual(len(nb.violations(5_992_206, 5_992_300)), 1)
        self.assertEqual(nb.violations(5_992_206, 5_992_000), [])

    def test_over_the_cap_is_flagged_even_when_shrinking(self):
        self.assertEqual(len(nb.violations(6_200_000, 6_100_000)), 1)


if __name__ == "__main__":
    unittest.main()
