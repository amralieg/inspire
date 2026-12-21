"""REQ-0966: every install path that gives the App its new-App catalog access also runs _grant_data_catalogs, so no path ships
without the read grant on each picked data catalog (schema mode once skipped it: REQ-0874). Checked on the source of every grant site."""
import ast
import os
import unittest

SRC = os.path.join(os.path.dirname(__file__), "..", "inspire_setup.py")


def calls(fn):
    return {n.func.id for n in ast.walk(fn) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)}


class GrantSites(unittest.TestCase):
    def test_every_path_that_opens_catalog_access_for_the_new_app_also_grants_the_picked_data_catalogs(self):
        tree = ast.parse(open(SRC, encoding="utf-8").read())
        sites = [f for f in ast.walk(tree) if isinstance(f, ast.FunctionDef) and "_catalog_access_for_new_apps" in calls(f)
                 and f.name != "_catalog_access_for_new_apps"]
        self.assertGreaterEqual(len(sites), 2, "schema mode and the normal install are both grant sites")
        for f in sites:
            self.assertIn("_grant_data_catalogs", calls(f), f"{f.name} gives the App catalog access but never grants the picked data catalogs")

    def test_a_planted_site_without_the_grant_is_caught(self):
        bad = ast.parse("def install(ctx, sp):\n    _catalog_access_for_new_apps(ctx, sp)\n").body[0]
        self.assertNotIn("_grant_data_catalogs", calls(bad))


if __name__ == "__main__":
    unittest.main()
