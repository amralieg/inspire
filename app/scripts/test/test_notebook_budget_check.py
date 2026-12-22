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


if __name__ == "__main__":
    unittest.main()
