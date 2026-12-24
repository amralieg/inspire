"""REQ-479 (Amr): the service principal must hold every permission up front; the installer grants the builder MANAGE on its schema, and a refusal warns."""
import unittest
from unittest import mock

import support

setup = support.load_setup()


def run(refuse=(), out=None):
    sqls = []

    def grant_error(w, warehouse, sql):
        sqls.append(sql)
        return "not the owner" if any(r in sql for r in refuse) else None
    ctx = {"BUILDER_SP_APP_ID": "sp-1", "CATALOG": "cat", "SCHEMA": "inspire", "WAREHOUSE_ID": "wh", "NOTEBOOK_PATH": "/n", "w": object(),
           "api": lambda *a, **k: mock.Mock(status_code=200, text="", json=lambda: {})}
    with mock.patch.object(setup, "_grant_error", grant_error), mock.patch.object(setup, "_shared_output_access", lambda *a: (True, "ok")):
        if out is None:
            setup._grant_builder(ctx)
        else:
            import contextlib, io
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                setup._grant_builder(ctx)
            out.append(buf.getvalue())
    return sqls


class Req479Test(unittest.TestCase):
    def test_builder_gets_use_catalog_and_manage_up_front(self):
        sqls = run()
        self.assertIn("GRANT USE CATALOG ON CATALOG `cat` TO `sp-1`", sqls)
        for p in ("USE SCHEMA", "CREATE TABLE", "MODIFY", "SELECT", "MANAGE"):
            self.assertIn(f"GRANT {p} ON SCHEMA `cat`.`inspire` TO `sp-1`", sqls)

    def test_a_refused_grant_does_not_stop_the_others(self):
        sqls = run(refuse=("MANAGE",))
        self.assertEqual(len(sqls), 6)

    def test_refused_grant_warning_names_sql_reason_and_who_can_run_it(self):
        out = []
        run(refuse=("MANAGE",), out=out)
        text = out[0]
        self.assertIn("GRANT MANAGE ON SCHEMA `cat`.`inspire` TO `sp-1`", text)
        self.assertIn("not the owner", text)
        self.assertIn("ask the owner of `cat` or a MANAGE holder", text)
        self.assertNotIn("GRANT SELECT ON SCHEMA `cat`.`inspire` TO `sp-1` (", text)

    def test_no_refusal_prints_no_warning(self):
        out = []
        run(out=out)
        self.assertNotIn("refused", out[0])


if __name__ == "__main__":
    unittest.main()
