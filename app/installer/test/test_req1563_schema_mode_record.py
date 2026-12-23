import unittest

import support

setup = support.load_setup()


class SchemaModeGrantRecord(unittest.TestCase):
    def test_schema_mode_records_the_install_catalog_it_granted_reads_on(self):
        env = setup.granted_catalog_env(["ops", "a"], "ops", schema_mode=True)
        self.assertEqual(setup.catalogs_recorded_in_app_yaml(
            setup.write_app_yaml_deploy("/tmp/req1563_app.yaml", "ops._inspire", "wh", "/n", "sp", None, None, env)), ["ops", "a"])

    def test_normal_mode_still_leaves_the_install_catalog_out(self):
        self.assertEqual(setup.granted_catalog_env(["ops", "a"], "ops"), setup.granted_catalog_env(["ops", "a"], "ops", schema_mode=False))
        self.assertNotIn("ops", setup.granted_catalog_env(["ops", "a"], "ops")[setup.GRANTED_CATALOGS_ENV])

    def test_schema_mode_revoke_fires_when_the_install_catalog_is_unpicked(self):
        ctx = {"SCHEMA_MODE": True, "CATALOG": "ops", "DATA_CATALOGS": ["a"], "PREVIOUS_GRANTED_CATALOGS": ["ops", "a"],
               "w": object(), "WAREHOUSE_ID": "wh"}
        ran = []
        orig = setup._run_scan_grants
        setup._run_scan_grants = lambda w, wh, sqls: ran.extend(sqls) or {}
        try:
            setup._revoke_dropped_catalogs(ctx, "SP", setup._read_catalogs(ctx))
        finally:
            setup._run_scan_grants = orig
        self.assertEqual(len(ran), 1)
        self.assertIn("`ops`", ran[0])


if __name__ == "__main__":
    unittest.main()
