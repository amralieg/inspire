import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy
import builder_sweep


class T(unittest.TestCase):
    def test_req_1199_dashboard_401_is_blocked_not_a_plain_red(self):
        r = walk_policy.red_reason("walk634r.mjs", 1, ["GET /workspaces 401\n"])
        self.assertIn("blocked: dashboard host needs a signed-in browser", r)
        self.assertIn("blocked: dashboard host", walk_policy.red_reason("w.mjs", 1, ["redirected to https://accounts.google.com/signin\n"]))
        self.assertEqual(walk_policy.red_reason("w.mjs", 1, ["GET /api/x 401\n"]), "walk w.mjs red rc=1")

    def test_req_1267_refused_seed_schema_names_the_discover_reseed(self):
        r = walk_policy.red_reason("fix800d.mjs", 1, ["seed schema refused\n"])
        self.assertTrue(r.endswith("fixture: seed schema refused, seed through Discover on samples data"))

    def test_req_1199_and_1267_combine_with_privilege_fault(self):
        r = walk_policy.red_reason("w.mjs", 1, ["User does not have SELECT on Table 'c.s.t'.\n", "seed schema denied\n"])
        self.assertEqual(r.count(";"), 2)

    def test_req_0839_0840_offline_builder_is_replaced_not_resumed(self):
        b = {"id": "b1", "state": "RUNNING", "started": 0, "last_push": 1000, "host_up": False}
        self.assertEqual(builder_sweep.status(b, 1100), "OFFLINE")
        self.assertEqual(builder_sweep.action(b, 1100), "replace")
        self.assertIn("replace", builder_sweep.line(b, 1100))
        self.assertEqual(builder_sweep.status({**b, "host_up": True}, 1100), "LIVE")
        self.assertEqual(builder_sweep.status({**b, "state": "DONE"}, 1100), "DONE")


if __name__ == "__main__":
    unittest.main()
