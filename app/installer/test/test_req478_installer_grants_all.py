import unittest
from unittest import mock

import support

setup = support.load_setup()


class Req478InstallerGrantsAll(unittest.TestCase):
    def test_the_installer_grants_the_builder_everything_it_needs_on_the_inspire_schema_in_one_pass(self):
        sqls = []
        ctx = {"BUILDER_SP_APP_ID": "sp-1", "CATALOG": "cat", "SCHEMA": "inspire", "WAREHOUSE_ID": "wh", "NOTEBOOK_PATH": "/n", "w": object(),
               "api": lambda *a, **k: mock.Mock(status_code=200, text="", json=lambda: {})}
        with mock.patch.object(setup, "_grant_error", lambda w, wh, sql: sqls.append(sql)), mock.patch.object(setup, "_shared_output_access", lambda *a: (True, "ok")):
            setup._grant_builder(ctx)
        want = ["GRANT USE CATALOG ON CATALOG `cat` TO `sp-1`"] + [f"GRANT {p} ON SCHEMA `cat`.`inspire` TO `sp-1`" for p in ("USE SCHEMA", "CREATE TABLE", "MODIFY", "SELECT", "MANAGE")]
        self.assertEqual([s for s in sqls if s in want], want, "every privilege the scratch App needed (USE SCHEMA, CREATE TABLE and the rest) is granted, in order, with no ask to the person")


if __name__ == "__main__":
    unittest.main()
