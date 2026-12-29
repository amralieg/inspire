import json, os, subprocess, sys, unittest
S = os.path.join(os.path.dirname(__file__), "..", "grant_walk_identity.py")


def run(*a):
    return subprocess.run([sys.executable, S, *a], capture_output=True, text=True)


class WarehouseGrant(unittest.TestCase):
    def test_1157_warehouse_flag_prints_can_manage_for_the_principal(self):
        r = run("--warehouse", "wh123", "sp-abc")
        self.assertEqual(r.returncode, 0)
        self.assertIn("/api/2.0/permissions/warehouses/wh123", r.stdout)
        body = json.loads(r.stdout.split("--json ", 1)[1])
        self.assertEqual(body["access_control_list"], [{"service_principal_name": "sp-abc", "permission_level": "CAN_MANAGE"}])

class SchemaGrant(unittest.TestCase):
    def test_1156_schema_flag_grants_app_read_on_each_schema_only(self):
        r = run("--schema", "sp-abc", "fx.sales", "fx.hr", "gx.ops")
        self.assertEqual(r.returncode, 0)
        lines = r.stdout.splitlines()
        self.assertEqual(lines, [
            "GRANT USE CATALOG ON CATALOG `fx` TO `sp-abc`",
            "GRANT USE CATALOG ON CATALOG `gx` TO `sp-abc`",
            "GRANT USE SCHEMA, SELECT, READ METADATA ON SCHEMA `fx`.`sales` TO `sp-abc`",
            "GRANT USE SCHEMA, SELECT, READ METADATA ON SCHEMA `fx`.`hr` TO `sp-abc`",
            "GRANT USE SCHEMA, SELECT, READ METADATA ON SCHEMA `gx`.`ops` TO `sp-abc`"])
        self.assertFalse([l for l in lines if "ON SCHEMA" in l and "USE CATALOG" in l])

    def test_1156_script_has_no_docstring(self):
        import ast
        self.assertIsNone(ast.get_docstring(ast.parse(open(S).read())))

class NoAccessFixture(unittest.TestCase):
    def test_1599_no_access_fixture_catalog_is_never_granted(self):
        for args in (("--app", "sp-abc", "inspire_walk_uae2_noacc"), ("sp-abc", "inspire_walk_uae2_noacc"),
                     ("--schema", "sp-abc", "inspire_walk_uae2_noacc.s"), ("--schema", "sp-abc", "ok.s", "x_noacc.t")):
            r = run(*args)
            self.assertNotEqual(r.returncode, 0, args)
            self.assertNotIn("GRANT", r.stdout, args)
            self.assertIn("_noacc", r.stderr, args)
        self.assertEqual(run("--app", "sp-abc", "fx").returncode, 0)


class WalkBriefNoGrantRule(unittest.TestCase):
    def test_req_1599_revoke_emits_revoke_and_show_grants_for_noacc(self):
        r = run("--revoke", "sp-abc", "inspire_walk_uae2_noacc")
        self.assertEqual(r.returncode, 0)
        self.assertEqual(r.stdout.splitlines(), [
            "REVOKE USE CATALOG ON CATALOG `inspire_walk_uae2_noacc` FROM `sp-abc`",
            "SHOW GRANTS ON CATALOG `inspire_walk_uae2_noacc`"])

    def test_req_1599_walk_readme_carries_the_no_grant_rule(self):
        text = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "live_walk", "README.md")).read()
        self.assertIn("No-GRANT rule (REQ-1599", text)
        self.assertIn("`_noacc`", text)


if __name__ == "__main__":
    unittest.main()
