import unittest

import support

release = support.release


class ReleaseTagTest(unittest.TestCase):
    def test_a_computed_or_requested_rc_ten_is_refused(self):
        for tag in ("v1.5.3-rc.10", "v1.5.3-rc.11", "v1.5.3-rc.0", "v1.5.10-rc.1", "v1.5.3-rc.x"):
            with self.assertRaises(release.ReleaseFailure, msg=tag):
                release.check_tag(tag)
            with self.assertRaises(release.ReleaseFailure, msg=tag):
                release.stamp(release.STARTER, tag)
        for tag in ("v1.5.3-rc.1", "v1.5.3-rc.9", "v1.5.3"):
            self.assertEqual(release.check_tag(tag), tag)


if __name__ == "__main__":
    unittest.main()
