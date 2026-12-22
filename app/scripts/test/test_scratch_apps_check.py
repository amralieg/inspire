import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import scratch_apps_check as sa


class Scratch(unittest.TestCase):
    def test_a_third_app_is_flagged(self):
        self.assertEqual(len(sa.violations(["c"], ["a", "b"])), 1)
        self.assertEqual(len(sa.violations(["a"], ["a", "b", "c"])), 1)

    def test_installs_on_the_two_scratch_apps_pass(self):
        self.assertEqual(sa.violations(["a", "b"], ["a", "b"]), [])


if __name__ == "__main__":
    unittest.main()
