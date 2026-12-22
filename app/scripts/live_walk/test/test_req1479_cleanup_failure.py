import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from owned_cleanup import created_app_guard  # noqa: E402


class CleanupFailureKeepsTheWalkFailure(unittest.TestCase):
    def setUp(self):
        self.ledger = os.path.join(tempfile.mkdtemp(), "ledger.txt")
        self.apps = set()
        self.logs = []

    def broken_delete(self, name):
        raise ConnectionError("delete refused")

    def walk(self, fail, delete):
        with created_app_guard("inspire-c98-mine", lambda n: n in self.apps, delete, self.ledger, log=self.logs.append):
            self.apps.add("inspire-c98-mine")
            if fail:
                raise ValueError("planted walk failure")

    def test_failed_delete_does_not_mask_the_walk_failure(self):
        with self.assertRaises(ValueError):
            self.walk(True, self.broken_delete)
        self.assertTrue(any("cleanup of inspire-c98-mine failed" in m for m in self.logs))

    def test_failed_delete_after_a_passing_walk_still_raises(self):
        with self.assertRaises(ConnectionError):
            with created_app_guard("inspire-c98-mine", lambda n: n in self.apps, self.broken_delete, self.ledger, keep_on_success=False, log=self.logs.append):
                self.apps.add("inspire-c98-mine")


if __name__ == "__main__":
    unittest.main()
