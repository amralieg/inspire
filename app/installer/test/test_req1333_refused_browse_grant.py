"""REQ-1333: a refused grant on the walk or install identity is never routed around.

The row relays a live refusal (a catalog grant the person cannot make). The product rule: the install stops before the deploy and
prints the exact GRANT a catalog owner runs; only the refused catalog is named; the other catalogs still got theirs.
Must-fail: a refused grant raises and names the statement. Must-keep: with no refusal nothing raises and no stop message exists.
"""
import unittest

import test_read_catalogs as rc

READ = rc.READ
REFUSED = RuntimeError("PERMISSION_DENIED: not allowed to grant BROWSE")


class RefusedBrowseGrantTest(unittest.TestCase):
    def test_a_refused_read_grant_stops_the_install_and_prints_the_exact_statement_for_that_catalog_only(self):
        with self.assertRaises(RuntimeError) as raised:
            rc.ConsentAndGrantTest.grant_read(self, ["sales", "finance"], listed=("ops", "sales", "finance"), fail={"CATALOG `finance`": REFUSED})
        message = str(raised.exception)
        self.assertIn(READ.format("finance"), message)
        self.assertIn("BROWSE", message, "the printed statement carries the BROWSE privilege that was refused")
        self.assertNotIn(READ.format("sales"), message)
        self.assertIn("before it deploys", message)

    def test_with_no_refusal_every_picked_catalog_is_granted_and_nothing_stops(self):
        grants, _, _, _ = rc.ConsentAndGrantTest.grant_read(self, ["sales", "finance"], listed=("ops", "sales", "finance"))
        self.assertEqual([g for g in grants if "BROWSE" in g and "READ VOLUME" in g and "`ops`" not in g], [READ.format("finance"), READ.format("sales")])


    def test_one_catalog_refused_on_both_its_read_and_its_create_schema_grant_counts_as_one_catalog(self):
        with self.assertRaises(RuntimeError) as raised:
            rc.ConsentAndGrantTest.grant_read(self, ["ops", "sales"], listed=("ops", "sales"), schema_mode=True, fail={"CATALOG `ops`": REFUSED})
        message = str(raised.exception)
        self.assertIn("cannot read 1 data catalog you picked", message)
        self.assertNotIn("2 data catalogs", message)


if __name__ == "__main__":
    unittest.main()
