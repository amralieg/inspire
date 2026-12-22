"""D-SL-8A (Amr): the installer grants READ METADATA to the App on each picked data catalog.

Row-named proof through the real grant step (the stubbed workspace the install tests use).
Must-keep: every picked catalog gets one GRANT naming READ METADATA to the App.
Must-fail: the same check, run against a stub of the grant list with READ METADATA taken out (a patched copy of the constant,
never a change in src), is caught.
"""
import unittest
from unittest import mock

import test_read_catalogs as rc

setup = rc.ts.setup


def read_metadata_missing(grants, picked):
    """Catalogs whose read GRANT does not name READ METADATA."""
    out = []
    for cat in picked:
        lines = [g for g in grants if f"ON CATALOG `{cat}`" in g and g.startswith("GRANT USE CATALOG")]
        if not any("READ METADATA" in g for g in lines):
            out.append(cat)
    return out


class ReadMetadataGrantTest(unittest.TestCase):
    PICKED = ["main", "sales"]

    def test_must_keep_each_picked_catalog_is_granted_read_metadata(self):
        grants, _, _, _ = rc.ConsentAndGrantTest.grant_read(self, self.PICKED, listed=("ops", "main", "sales"))
        self.assertEqual(read_metadata_missing(grants, self.PICKED), [])

    def test_must_fail_a_grant_list_without_read_metadata_is_caught(self):
        stub = tuple(p for p in setup.SCAN_GRANTS if p != "READ METADATA")
        with mock.patch.object(setup, "SCAN_GRANTS", stub):
            grants, _, _, _ = rc.ConsentAndGrantTest.grant_read(self, self.PICKED, listed=("ops", "main", "sales"))
        self.assertEqual(read_metadata_missing(grants, self.PICKED), self.PICKED)


if __name__ == "__main__":
    unittest.main()
