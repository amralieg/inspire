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
        r = run("--schema", "sp-abc", "fx.sales", "fx.hr")
        self.assertEqual(r.returncode, 0)
        self.assertEqual(r.stdout.splitlines(), [
            "GRANT USE CATALOG, USE SCHEMA, SELECT, READ METADATA ON SCHEMA `fx`.`sales` TO `sp-abc`",
            "GRANT USE CATALOG, USE SCHEMA, SELECT, READ METADATA ON SCHEMA `fx`.`hr` TO `sp-abc`"])


if __name__ == "__main__":
    unittest.main()
