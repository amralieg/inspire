import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import inspire_setup  # noqa: E402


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


if __name__ == "__main__":
    unittest.main()
