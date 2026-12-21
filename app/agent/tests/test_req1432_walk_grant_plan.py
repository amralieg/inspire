"""REQ-1432: the Discover walk failed because the walk principal lacked a grant; the plan script must print every privilege the walk needs.

Runs the real script (scripts/grant_walk_identity.py). Must-fail: a plan missing a privilege is caught by `missing()`.
Must-keep: the shipped plan holds every privilege on every catalog, one statement per catalog, for the walk and for the App principal.
"""
import importlib.util
import pathlib
import subprocess
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "grant_walk_identity.py"
spec = importlib.util.spec_from_file_location("grant_walk_identity", SCRIPT)
gwi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gwi)

WALK_NEEDS = ("USE CATALOG", "BROWSE", "USE SCHEMA", "SELECT", "READ VOLUME")
APP_NEEDS = ("USE CATALOG", "USE SCHEMA", "SELECT", "READ METADATA")


def missing(plan, needs, principal, catalogs):
    """Every (catalog, privilege) the plan fails to grant to the principal."""
    gaps = []
    for c in catalogs:
        stmt = next((s for s in plan if s.endswith(f"ON CATALOG `{c}` TO `{principal}`")), "")
        gaps += [(c, p) for p in needs if p not in stmt.split(" ON CATALOG")[0].replace("GRANT ", "").split(", ")]
    return gaps


class WalkGrantPlanTest(unittest.TestCase):
    CATS = ["cat_a", "cat_b"]

    def test_the_walk_plan_grants_every_needed_privilege_on_every_catalog(self):
        self.assertEqual(missing(gwi.grant_plan("walk-sp", self.CATS), WALK_NEEDS, "walk-sp", self.CATS), [])

    def test_the_app_plan_grants_the_source_check_privileges(self):
        self.assertEqual(missing(gwi.app_grant_plan("app-sp", self.CATS), APP_NEEDS, "app-sp", self.CATS), [])

    def test_a_planted_plan_without_browse_or_a_catalog_is_caught(self):
        bad = ["GRANT USE CATALOG, USE SCHEMA, SELECT, READ VOLUME ON CATALOG `cat_a` TO `walk-sp`"]
        gaps = missing(bad, WALK_NEEDS, "walk-sp", self.CATS)
        self.assertIn(("cat_a", "BROWSE"), gaps)
        self.assertIn(("cat_b", "USE CATALOG"), gaps)

    def test_the_command_line_prints_one_statement_per_catalog_and_exits_zero(self):
        done = subprocess.run([sys.executable, "-I", str(SCRIPT), "walk-sp", *self.CATS], capture_output=True, text=True, timeout=60)
        self.assertEqual(done.returncode, 0, done.stderr)
        lines = done.stdout.strip().splitlines()
        self.assertEqual(len(lines), 2)
        self.assertEqual(missing(lines, WALK_NEEDS, "walk-sp", self.CATS), [])

    def test_too_few_arguments_prints_usage_and_exits_two(self):
        done = subprocess.run([sys.executable, "-I", str(SCRIPT), "walk-sp"], capture_output=True, text=True, timeout=60)
        self.assertEqual(done.returncode, 2)


if __name__ == "__main__":
    unittest.main()
