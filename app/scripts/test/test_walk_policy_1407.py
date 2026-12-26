import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1407(self):
        self.assertEqual(sweep.fixture_fault(["BROWSE"]), "fixture: signed-in user lacks BROWSE")
        self.assertIsNone(sweep.fixture_fault([]))

    def test_req_1407_wired_into_grant_walk_identity(self):
        import grant_walk_identity as g
        self.assertEqual(g.main(["--have", "USE CATALOG,USE SCHEMA,SELECT,READ VOLUME"]), 1)
        self.assertEqual(g.main(["--have", ",".join(g.READ)]), 0)

    def test_red_walk_names_the_missing_privilege(self):
        lines = ["PERMISSION_DENIED: User does not have SELECT on Table 'c.s.t'.\n", "User does not have SELECT on Table 'c.s.u'.\n"]
        self.assertEqual(sweep.red_reason("walk1.mjs", 1, lines), "walk walk1.mjs red rc=1; fixture: signed-in user lacks SELECT")
        self.assertEqual(sweep.red_reason("walk1.mjs", 1, ["boom\n"]), "walk walk1.mjs red rc=1")

    def test_the_walk_job_and_upload_use_it(self):
        live = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "live_walk")
        self.assertIn("red_reason(script, rc, lines)", open(os.path.join(live, "walk_job.py")).read())
        self.assertIn("walk_policy.py", open(os.path.join(live, "submit_walk.py")).read())


if __name__ == "__main__":
    unittest.main()
