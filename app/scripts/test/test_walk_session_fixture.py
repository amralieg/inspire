import pathlib
import sys
import tempfile
import unittest

HERE = pathlib.Path(__file__).resolve().parent.parent / "live_walk"
sys.path.insert(0, str(HERE))
import walk_session_fixture as ws


class Recorder:
    def __init__(self):
        self.statements = []

    def __call__(self, statement):
        self.statements.append(statement)
        if statement.startswith("SELECT COUNT"):
            return [[ws.ROWS]]
        return []


class WalkSessionFixture(unittest.TestCase):
    def setUp(self):
        self.ledger = tempfile.NamedTemporaryFile(delete=False).name
        pathlib.Path(self.ledger).unlink()

    def test_creates_every_table_and_grants_each_principal_on_the_schema(self):
        sql = Recorder()
        fqns = ws.ensure_all(sql, "cat", "sch", ws.TABLES, ws.ROWS, self.ledger, ["app-sp", "walk-sp"])
        self.assertEqual(fqns, ["cat.sch.orders_fx", "cat.sch.orders_fx2"])
        text = "\n".join(sql.statements)
        self.assertIn("GRANT USE SCHEMA, SELECT, READ METADATA ON SCHEMA `cat`.`sch` TO `app-sp`", text)
        self.assertIn("GRANT USE CATALOG ON CATALOG `cat` TO `walk-sp`", text)

    def test_never_grants_on_a_noacc_catalog(self):
        with self.assertRaises(SystemExit):
            ws.grants("inspire_walk_uae2_noacc", "sch", ["app-sp"])


if __name__ == "__main__":
    unittest.main()
