"""REQ-822: the grant read-back reads raw JSON, so BROWSE (missing from an old SDK's Privilege enum) is not reported missing."""
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import inspire_setup  # noqa: E402

PLAN = ["GRANT USE CATALOG, BROWSE, CREATE SCHEMA ON CATALOG `amr_ali_cat_02` TO `sp`"]
JSON = {"privilege_assignments": [{"principal": "sp", "privileges": [{"privilege": "BROWSE"}, {"privilege": "CREATE_SCHEMA"}, {"privilege": "USE_CATALOG"}]}]}


def _w():
    calls = []

    def do(method, path, query=None, **kw):
        calls.append((method, path, query))
        return JSON
    old = lambda securable_type, full_name, principal=None: types.SimpleNamespace(  # old SDK enum: BROWSE parses to None
        privilege_assignments=[types.SimpleNamespace(privileges=[types.SimpleNamespace(privilege=None if p == "BROWSE" else types.SimpleNamespace(value=p)) for p in ("USE_CATALOG", "BROWSE", "CREATE_SCHEMA")])])
    return types.SimpleNamespace(grants=types.SimpleNamespace(get_effective=old), api_client=types.SimpleNamespace(do=do)), calls


class GrantReadbackBrowse(unittest.TestCase):
    def test_browse_held_is_not_missing(self):
        w, calls = _w()
        self.assertEqual(inspire_setup._missing_privileges(w, "sp", PLAN), [])
        self.assertEqual(calls, [("GET", "/api/2.1/unity-catalog/effective-permissions/catalog/amr_ali_cat_02", {"principal": "sp"})])


if __name__ == "__main__":
    unittest.main()
