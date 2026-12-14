"""C71-INST-CREATESCHEMA: the App's principal needs CREATE SCHEMA on every catalog the person picked; a dropped catalog loses it again (REQ-420)."""
import contextlib
import io
import unittest
from unittest import mock

import support

setup = support.load_setup()


class CreateSchemaGrantTest(unittest.TestCase):
    def run_grants(self, picked, previous, confirm=True):
        ran = []
        ctx = {"w": object(), "WAREHOUSE_ID": "wh", "CATALOG": "ops", "DATA_CATALOGS": picked, "PREVIOUS_GRANTED_CATALOGS": previous}
        said = setup.REVOKE_YES if confirm else setup.REVOKE_NO
        with mock.patch.object(setup, "_run_statement", lambda _w, _wh, sql: ran.append(sql)), mock.patch.object(setup, "_get_widget_value", lambda name: said), \
                contextlib.redirect_stdout(io.StringIO()):
            setup._grant_data_catalogs(ctx, "SP")
        return ran

    def test_every_picked_catalog_gets_create_schema(self):
        ran = self.run_grants(["a", "b"], [])
        for name in ("a", "b"):
            self.assertIn(f"GRANT CREATE SCHEMA ON CATALOG `{name}` TO `SP`", ran)

    def test_a_dropped_catalog_loses_create_schema_after_confirm_and_keeps_it_before(self):
        ran = self.run_grants(["a"], ["a", "c"])
        self.assertIn("REVOKE CREATE SCHEMA ON CATALOG `c` FROM `SP`", ran)
        self.assertNotIn("REVOKE CREATE SCHEMA ON CATALOG `a` FROM `SP`", ran)
        ran = self.run_grants(["a"], ["a", "c"], confirm=False)
        self.assertEqual([sql for sql in ran if sql.startswith("REVOKE")], [])


if __name__ == "__main__":
    unittest.main()
