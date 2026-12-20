"""REQ-1476: a fresh install gives the App's service principal CAN_MANAGE on the installing person's inspire_output folder (created if missing),
so Generate docs save does not 404, with no grant by hand. The other grants of the step stay as they were."""
import unittest

import support
import test_setup as ts

setup = support.load_setup()
OWN = "/Users/someone@example.com/inspire_output"
CAN_MANAGE = {"access_control_list": [{"service_principal_name": "SP", "permission_level": "CAN_MANAGE"}]}


class OwnOutputGrantTest(unittest.TestCase):
    def install(self):
        api, calls = ts.lakebase_api(catalog=((404, {}),), make_catalog=ts.REFUSED_CATALOG)
        ts.GrantPlanTest.grant(self, [], listed=("main",), api=api)
        return calls

    def test_fresh_install_plans_can_manage_for_the_app_principal_on_the_own_output_folder(self):
        calls = self.install()
        self.assertIn(("POST", "/api/2.0/workspace/mkdirs", {"path": OWN}), calls, "the folder is created when missing")
        self.assertIn(("GET", f"/api/2.0/workspace/get-status?path={OWN}", None), calls)
        after = calls[calls.index(("GET", f"/api/2.0/workspace/get-status?path={OWN}", None)):]
        self.assertIn(("PATCH", "/api/2.0/permissions/directories/1", CAN_MANAGE), after, "CAN_MANAGE for the App principal follows the lookup")

    def test_existing_grants_are_unchanged(self):
        calls = self.install()
        self.assertIn(("POST", "/api/2.0/workspace/mkdirs", {"path": "/Shared/demos"}), calls)
        self.assertIn(("PATCH", "/api/2.0/permissions/sql/warehouses/wh", CAN_MANAGE), calls)
        self.assertIn(("PATCH", "/api/2.0/permissions/directories/1", CAN_MANAGE), calls)

    def test_a_refused_folder_is_a_warning_naming_the_way_out_not_a_stop(self):
        api, calls = ts.lakebase_api(catalog=((404, {}),), make_catalog=ts.REFUSED_CATALOG)
        text = setup._own_inspire_output_access(lambda m, p, b=None: ts.Resp(403, {}, "denied"), "someone@example.com", "SP")
        self.assertIn(OWN, text)
        self.assertIn("A workspace admin can create it and give SP Can Manage on it", text)


if __name__ == "__main__":
    unittest.main()
