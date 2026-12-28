import types
import unittest
from unittest import mock

import test_read_catalogs as rc

inspire_setup = rc.ts.setup


def _w(held_by_catalog):
    def do(method, path, query=None, **kw):
        name = path.rsplit("/", 1)[-1]
        return {"privilege_assignments": [{"principal": "sp", "privileges": [{"privilege": p} for p in held_by_catalog[name]]}]}
    return types.SimpleNamespace(api_client=types.SimpleNamespace(do=do))


class ReadMetadataReadback(unittest.TestCase):
    def test_a_picked_catalog_where_the_app_lacks_read_metadata_is_named(self):
        w = _w({"a": ["USE_CATALOG", "BROWSE", "SELECT"], "b": ["USE_CATALOG", "READ_METADATA"]})
        self.assertEqual(inspire_setup._read_metadata_missing(w, "sp", ["a", "b"]), ["READ METADATA on catalog a"])

    def test_nothing_is_named_when_every_picked_catalog_holds_it(self):
        w = _w({"a": ["READ_METADATA"], "b": ["ALL_PRIVILEGES"]})
        self.assertEqual(inspire_setup._read_metadata_missing(w, "sp", ["a", "b"]), [])

    def test_an_unreadable_catalog_is_not_reported_as_missing(self):
        def do(*a, **k):
            raise RuntimeError("denied")
        self.assertEqual(inspire_setup._read_metadata_missing(types.SimpleNamespace(api_client=types.SimpleNamespace(do=do)), "sp", ["a"]), [])

    def test_the_install_prints_each_catalog_the_app_lacks_read_metadata_on_and_keeps_going(self):
        with mock.patch.object(rc.ts.setup, "_read_metadata_missing", lambda w, sp, cats: [f"READ METADATA on catalog {c}" for c in cats]):
            _, _, _, said = rc.ConsentAndGrantTest.grant_read(self, ["main", "sales"], listed=("ops", "main", "sales"))
        self.assertIn("Permission Required: the App does not hold READ METADATA on catalog main yet; a catalog admin runs GRANT READ METADATA on it", said)
        self.assertIn("READ METADATA on catalog sales yet", said)

    def test_the_install_prints_no_read_metadata_line_when_nothing_is_missing(self):
        with mock.patch.object(rc.ts.setup, "_read_metadata_missing", lambda w, sp, cats: []):
            _, _, _, said = rc.ConsentAndGrantTest.grant_read(self, ["main"], listed=("ops", "main"))
        self.assertNotIn("does not hold READ METADATA", said)


if __name__ == "__main__":
    unittest.main()
