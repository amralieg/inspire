import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import amr_asks_check


class AmrAsksCheck(unittest.TestCase):
    def test_a_step_with_no_denial_is_flagged(self):
        self.assertEqual(len(amr_asks_check.violations('# STEP 1\ndatabricks grants update\n')), 1)

    def test_a_quoted_denial_destructive_or_outward_step_passes(self):
        text = '# STEP 1\n# DENIED: "PERMISSION_DENIED: no MANAGE"\nx\n# STEP 2\n# DESTRUCTIVE: wipe\ny\n# STEP 3\n# OUTWARD: message\nz\n'
        self.assertEqual(amr_asks_check.violations(text), [])

    def test_an_empty_quote_does_not_count(self):
        self.assertTrue(amr_asks_check.violations('# STEP 1\n# DENIED: ""\nx\n'))


if __name__ == "__main__":
    unittest.main()
