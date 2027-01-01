"""REQ-0861 (PRESENT): schema-mode install makes <App folder>/mvp and gives the App principal CAN_MANAGE on it.

must-keep: the real _mvp_folder_access creates the folder and patches CAN_MANAGE for the principal.
must-fail: with mkdirs refused, the real function says the folder could not be made, and a stub that only reports success never patches, so
the CAN_MANAGE assertion fails on it."""
import unittest

import support  # noqa: F401
import test_setup as t

setup = t.setup
NOTEBOOK = "/Users/someone@example.com/inspire-ai/inspire-ai/dbx_inspire_ai_agent"
FOLDER = "/Users/someone@example.com/inspire-ai/inspire-ai/mvp"


def _patches(calls):
    return [b["access_control_list"][0] for m, p, b in calls if m == "PATCH" and "/permissions/directories/" in p]


class Req0861Test(unittest.TestCase):
    def test_must_keep_the_mvp_folder_is_made_and_the_app_principal_can_manage_it(self):
        api, calls = t.lakebase_api()
        said = setup._mvp_folder_access(api, NOTEBOOK, "SPNEW")
        self.assertIn(("POST", "/api/2.0/workspace/mkdirs", {"path": FOLDER}), calls)
        self.assertEqual([(a["service_principal_name"], a["permission_level"]) for a in _patches(calls)], [("SPNEW", "CAN_MANAGE")])
        self.assertIn(f"CAN_MANAGE on {FOLDER}", said)

    def test_must_fail_a_refused_mkdirs_is_said_and_a_stub_that_only_claims_success_grants_nothing(self):
        api, calls = t.lakebase_api()
        refuse = lambda method, path, body=None: t.Resp(403, {"message": "denied"}) if path.endswith("/mkdirs") else api(method, path, body)
        said = setup._mvp_folder_access(refuse, NOTEBOOK, "SPNEW")
        self.assertIn("could not be created", said)
        self.assertEqual(_patches(calls), [])
        stub_calls = []
        stub = lambda notebook, sp: stub_calls.append(("POST", "/api/2.0/workspace/mkdirs", {"path": FOLDER})) or f"CAN_MANAGE on {FOLDER}"
        stub(NOTEBOOK, "SPNEW")
        self.assertEqual(_patches(stub_calls), [], "the planted stub never patches: the defect the check can see")

    def test_must_fail_a_refused_permission_patch_is_said_with_the_folder_and_the_principal_not_a_tick(self):
        api, calls = t.lakebase_api()
        refuse = lambda method, path, body=None: t.Resp(403, {"message": "denied"}) if method == "PATCH" and "/permissions/directories/" in path else api(method, path, body)
        said = setup._mvp_folder_access(refuse, NOTEBOOK, "SPNEW")
        self.assertIn("cannot save MVPs", said)
        self.assertIn(FOLDER, said)
        self.assertIn("SPNEW", said)
        self.assertNotIn("\u2705", said)

    def _deploy(self, **extra):
        seen = []
        real = setup._mvp_folder_access
        setup._mvp_folder_access = lambda api, notebook, sp: seen.append((notebook, sp)) or "mvp folder said"
        try:
            t.AppYamlTest("deploy").deploy(extra)
        finally:
            setup._mvp_folder_access = real
        return seen

    def test_the_schema_mode_install_makes_the_mvp_folder_for_the_new_app_principal_and_the_plain_install_does_not(self):
        self.assertEqual(self._deploy(SCHEMA_MODE=True), [("/Shared/inspire-ai/dbx_inspire_ai_agent", "SPNEW")])
        self.assertEqual(self._deploy(SCHEMA_MODE=False), [])


if __name__ == "__main__":
    unittest.main()
