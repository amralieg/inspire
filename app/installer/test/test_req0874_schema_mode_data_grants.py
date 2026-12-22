import unittest
from unittest import mock

import test_setup as ts

setup = ts.setup
SCAN = ts.SCAN_PREFIX + "`{0}` TO `SP`"


class SchemaModeDataGrants(unittest.TestCase):
    def install(self):
        return ts.GrantPlanTest("grant").grant(["main", "sales", "finance"], schema_mode=True)

    def test_req0874_schema_mode_install_reads_every_picked_catalog_including_the_install_catalog(self):
        grants, _, executed, _ = self.install()
        for cat in ("main", "sales", "finance"):
            self.assertIn(SCAN.format(cat), grants)
        made = [s for s, _ in executed]
        self.assertIn("GRANT CREATE SCHEMA ON CATALOG `main` TO `SP`", made)
        self.assertNotIn("GRANT CREATE SCHEMA ON CATALOG `sales` TO `SP`", made)

    def test_req0874_must_fail_a_schema_mode_that_skips_the_data_catalog_grants_is_caught(self):
        with mock.patch.object(setup, "_grant_data_catalogs", lambda ctx, sp: None):
            grants, _, _, _ = self.install()
        self.assertFalse([cat for cat in ("main", "sales", "finance") if SCAN.format(cat) in grants])

    def test_req0874_must_fail_a_read_filter_that_drops_the_install_catalog_in_schema_mode_is_caught(self):
        with mock.patch.object(setup, "_read_catalogs", lambda ctx: [c for c in ctx.get("DATA_CATALOGS") or [] if c != ctx["CATALOG"]]):
            grants, _, _, _ = self.install()
        self.assertNotIn(SCAN.format("main"), grants)
        self.assertIn(SCAN.format("sales"), grants)


if __name__ == "__main__":
    unittest.main()
