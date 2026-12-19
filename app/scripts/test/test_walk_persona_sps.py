import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_persona_sps import render, plan, PERSONAS


class WalkPersonaSps(unittest.TestCase):
    # REQ-758: Amr asked for the commands that create the test SPs; one SP per persona, none an admin, each grant scoped to a catalog.
    def test_one_sp_per_persona_with_numbered_steps(self):
        out = render("my-aws", "cat", "wh1", ["src"])
        for persona in PERSONAS:
            self.assertIn(f"--display-name inspire-walk-{persona} ", out)
        self.assertIn("Step 1: Confirm", out)
        self.assertEqual(len(plan("p", "c", "w")), len(PERSONAS) + 2)

    def test_least_privilege_no_admin_no_all_privileges(self):
        out = render("p", "cat", "wh1", ["src"])
        for bad in ("ALL PRIVILEGES", "admins", "allow-cluster-create", "METASTORE"):
            self.assertNotIn(bad, out)
        self.assertIn("ON CATALOG `src`", out)

    # The $APP_ID must sit outside single quotes or the shell sends the literal text.
    def test_app_id_is_expanded_by_the_shell(self):
        out = render("p", "cat", "wh1", ["src"])
        self.assertIn("TO `'\"$APP_ID\"'`", out)
        self.assertIn("\"service_principal_name\":\"'\"$APP_ID\"'\"", out)

    def test_only_run_and_job_personas_get_the_warehouse(self):
        self.assertEqual(render("p", "c", "wh1").count("warehouses set-permissions wh1"), 2)


if __name__ == "__main__":
    unittest.main()
