import contextlib
import io
import unittest
from unittest import mock

import support

setup = support.load_setup()


def granted(schema_mode):
    ran = []
    ctx = {"w": object(), "WAREHOUSE_ID": "wh", "CATALOG": "ops", "SCHEMA": "inspire", "SCHEMA_MODE": schema_mode, "DATA_CATALOGS": ["ops", "sales"]}
    with mock.patch.object(setup, "_run_scan_grants", lambda w, wh, grants: ran.extend(grants) or {}), contextlib.redirect_stdout(io.StringIO()):
        setup._grant_account_users(ctx)
    return ran


class AccountUsersGrantsHaveNoModeSplit(unittest.TestCase):
    def test_a_data_catalog_that_is_the_inspire_catalog_gets_use_schema_for_account_users_in_either_mode(self):
        for schema_mode in (False, True):
            ran = granted(schema_mode)
            self.assertIn("GRANT USE SCHEMA ON CATALOG `ops` TO `account users`", ran, schema_mode)
            self.assertIn("GRANT USE CATALOG ON CATALOG `ops` TO `account users`", ran, schema_mode)
            self.assertIn("GRANT USE CATALOG ON CATALOG `sales` TO `account users`", ran, schema_mode)
            self.assertIn("GRANT USE SCHEMA ON CATALOG `sales` TO `account users`", ran, schema_mode)
            self.assertEqual(len(ran), len(set(ran)), ran)

    def test_catalog_mode_and_schema_mode_grant_the_same_statements_to_account_users(self):
        self.assertEqual(sorted(granted(False)), sorted(granted(True)))


if __name__ == "__main__":
    unittest.main()
