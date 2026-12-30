import pathlib
import sys
import tempfile
import unittest

HERE = pathlib.Path(__file__).resolve().parent.parent / "live_walk"
sys.path.insert(0, str(HERE))
import ten_million_fixture as fx
import req080_live_check as live


class Recorder:
    def __init__(self, count=None):
        self.statements = []
        self.count = count

    def __call__(self, statement):
        self.statements.append(statement)
        if statement.startswith("CREATE OR REPLACE TABLE"):
            self.count = fx.ROWS
        if statement.startswith("SELECT COUNT"):
            return [[self.count]] if self.count is not None else []
        return []


class TenMillionFixture(unittest.TestCase):
    def setUp(self):
        self.ledger = tempfile.NamedTemporaryFile(delete=False).name
        pathlib.Path(self.ledger).unlink()

    def test_creates_ten_million_rows_and_records_the_schema(self):
        sql = Recorder(count=None)
        fqn, rows = fx.ensure(sql, "cat", "sch", "t", fx.ROWS, self.ledger)
        self.assertEqual((fqn, rows), ("cat.sch.t", 10_000_000))
        text = "\n".join(sql.statements)
        self.assertIn("CREATE SCHEMA IF NOT EXISTS `cat`.`sch`", text)
        self.assertIn("range(10000000)", text)
        self.assertIn("cat.sch", fx.ow.owned_names(self.ledger))

    def test_is_idempotent_when_the_table_already_has_the_rows(self):
        sql = Recorder(count=10_000_000)
        fx.ensure(sql, "cat", "sch", "t", fx.ROWS, self.ledger)
        self.assertFalse(any("range(" in s for s in sql.statements))

    def test_rebuilds_a_table_with_the_wrong_row_count(self):
        sql = Recorder(count=5)
        fx.ensure(sql, "cat", "sch", "t", fx.ROWS, self.ledger)
        self.assertTrue(any("range(10000000)" in s for s in sql.statements))

    def test_cleanup_refuses_a_schema_it_did_not_record(self):
        sql = Recorder()
        dropped = []
        fx.cleanup(sql, "cat", "other", "t", self.ledger, dropped.append, execute=True)
        self.assertEqual(dropped, [])
        self.assertFalse(any(s.startswith("DROP") for s in sql.statements))

    def test_cleanup_drops_only_a_recorded_schema_and_only_on_execute(self):
        fx.ow.record(self.ledger, "cat.sch")
        sql, dropped = Recorder(), []
        fx.cleanup(sql, "cat", "sch", "t", self.ledger, dropped.append, execute=False)
        self.assertEqual((dropped, sql.statements), ([], []))
        fx.cleanup(sql, "cat", "sch", "t", self.ledger, dropped.append, execute=True)
        self.assertEqual(dropped, ["cat.sch"])
        self.assertIn("DROP TABLE IF EXISTS `cat`.`sch`.`t`", sql.statements)

    def test_rejects_unsafe_identifiers(self):
        with self.assertRaises(ValueError):
            fx.ensure(Recorder(), "cat", "s;DROP", "t", fx.ROWS, self.ledger)

    def test_live_check_passes_only_when_the_capped_count_reports_more(self):
        cap = live.shell_sql.CAPS["count_cap"]
        self.assertTrue(live.check(lambda s: [[cap + 1]], "c.s.t", 30)[0])
        self.assertFalse(live.check(lambda s: [[41]], "c.s.t", 30)[0])


if __name__ == "__main__":
    unittest.main()
