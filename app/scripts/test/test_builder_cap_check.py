import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import builder_cap_check


class BuilderCapCheck(unittest.TestCase):
    def test_a_seventh_builder_is_flagged(self):
        self.assertTrue(builder_cap_check.violations([("13:00", 7, 10.0)]))

    def test_burn_at_the_cap_is_flagged(self):
        self.assertTrue(builder_cap_check.violations([("16:30", 5, 16.0)]))

    def test_a_refill_at_the_ceiling_is_flagged(self):
        self.assertTrue(builder_cap_check.violations([("13:00", 6, 10.0), ("13:10", 5, 10.0), ("13:20", 6, 10.0)]) == [])
        self.assertTrue(builder_cap_check.violations([("13:00", 6, 10.0), ("13:10", 6, 10.0), ("13:20", 7, 10.0)]))

    def test_steady_and_shrinking_pass(self):
        self.assertEqual(builder_cap_check.violations([("13:00", 6, 10.0), ("13:10", 5, 9.0), ("13:20", 4, 8.0)]), [])


if __name__ == "__main__":
    unittest.main()
