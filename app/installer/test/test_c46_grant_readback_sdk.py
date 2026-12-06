"""REQ-822: the grant read-back works with SDKs whose get_effective wants an enum (.value) and with SDKs that take a str."""
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import inspire_setup  # noqa: E402

PLAN = ["GRANT USE CATALOG, BROWSE ON CATALOG `c` TO `sp`"]


def _result():
    held = [types.SimpleNamespace(privilege=types.SimpleNamespace(value=v)) for v in ("USE_CATALOG", "BROWSE")]
    return types.SimpleNamespace(privilege_assignments=[types.SimpleNamespace(privileges=held)])


def _w(old_sdk):
    def get_effective(securable_type, full_name, principal=None):
        if old_sdk:
            securable_type.value  # old SDK reads .value; a plain str raises AttributeError
        else:
            assert f"{securable_type}" == "catalog"  # new SDK puts it in the URL
        return _result()
    return types.SimpleNamespace(grants=types.SimpleNamespace(get_effective=get_effective))


class GrantReadbackSdk(unittest.TestCase):
    def test_old_sdk_enum_signature(self):
        self.assertEqual(inspire_setup._missing_privileges(_w(True), "sp", PLAN), [])

    def test_new_sdk_str_signature(self):
        self.assertEqual(inspire_setup._missing_privileges(_w(False), "sp", PLAN), [])


if __name__ == "__main__":
    unittest.main()
