"""Offline acceptance for the REQ-800 leftover check. Run: python3 -I lifecycle_test_test.py"""
import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lifecycle_assert_job import leftovers
A = "inspire-b356-lc"


class Leftovers(unittest.TestCase):
    def test_clean(self):
        self.assertEqual(leftovers([(1, {"dbx_inspire_ai_test": "other"}), (2, None)], ["x"], [], False, A), [])

    def test_injected_job_is_found(self):
        self.assertEqual(leftovers([(7, {"dbx_inspire_ai_test": A})], [], [], False, A), ["job 7"])

    def test_app_table_and_schema_are_found(self):
        self.assertEqual(leftovers([], [A], ["t"], True, A), [f"app {A}", "table t", "schema"])


if __name__ == "__main__":
    unittest.main()
