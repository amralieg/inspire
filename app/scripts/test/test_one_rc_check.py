import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import one_rc_check as rc


class OneRc(unittest.TestCase):
    def test_two_pre_releases_of_one_version_are_flagged(self):
        self.assertEqual(len(rc.violations(["v1.5.3-rc.1", "v1.5.3-rc.2"])), 1)

    def test_one_per_version_and_final_tags_pass(self):
        self.assertEqual(rc.violations(["v1.5.3-rc.1", "v1.5.4-rc.1", "v1.5.2"]), [])


if __name__ == "__main__":
    unittest.main()
