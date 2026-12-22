import unittest

import support

setup = support.load_setup()


class ReadMetadataOnInstallCatalog(unittest.TestCase):
    def test_plan_grants_read_metadata_on_install_catalog(self):
        plan = setup._grant_plan("sp", "cat", "sch", set())
        self.assertIn("GRANT READ METADATA ON CATALOG `cat` TO `sp`", plan)

    def test_refused_read_metadata_blocks_the_install(self):
        sql = "GRANT READ METADATA ON CATALOG `cat` TO `sp`"
        self.assertEqual(setup._blocking_read_grants({sql: "denied"}), {sql: "denied"})

    def test_unrelated_refusal_does_not_block(self):
        self.assertEqual(setup._blocking_read_grants({"GRANT CREATE SCHEMA ON CATALOG `c` TO `sp`": "x"}), {})


if __name__ == "__main__":
    unittest.main()
