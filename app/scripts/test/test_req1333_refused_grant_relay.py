import contextlib
import io
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import grant_walk_identity as g


class Req1333RefusedGrantRelay(unittest.TestCase):
    def run_main(self, argv):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = g.main(argv)
        return code, out.getvalue().splitlines()

    def test_a_refused_grant_is_relayed_blocked_with_the_exact_owner_statement(self):
        code, lines = self.run_main(["--refused", "walker@example.com", "fixture_a", "fixture_b"])
        self.assertEqual(code, 1)
        self.assertEqual(len(lines), 2)
        for cat, line in zip(("fixture_a", "fixture_b"), lines):
            self.assertTrue(line.startswith(f"BLOCKED: the grant on catalog `{cat}` was refused"), line)
            self.assertIn(f"GRANT USE CATALOG, BROWSE, USE SCHEMA, SELECT, READ VOLUME ON CATALOG `{cat}` TO `walker@example.com`", line)

    def test_the_plain_plan_is_unchanged(self):
        code, lines = self.run_main(["walker@example.com", "fixture_a"])
        self.assertEqual((code, [l for l in lines if l.startswith("BLOCKED")]), (0, []))


if __name__ == "__main__":
    unittest.main()
