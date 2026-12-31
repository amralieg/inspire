import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy
import conduct_check


class T(unittest.TestCase):
    def test_an_ended_walk_with_results_unread_or_app_left_is_flagged(self):
        walks = [{"key": "walk078b", "ended": True, "results_read": False, "app_deleted": False}, {"key": "w2", "ended": True, "results_read": True, "app_deleted": False}]
        self.assertEqual(walk_policy.closeout_gaps(walks), ["REQ-1207 walk078b ended: results.json not read, App not deleted", "REQ-1207 w2 ended: App not deleted"])

    def test_closed_out_and_running_walks_pass(self):
        self.assertEqual(walk_policy.closeout_gaps([{"key": "a", "ended": True, "results_read": True, "app_deleted": True}, {"key": "b", "ended": False}]), [])

    def test_the_conduct_entry_runs_it(self):
        got = conduct_check.state_gates({"walks": [{"key": "walk078b", "ended": True, "results": {}}]}, 2_000_000_000)["walk_policy"]
        self.assertIn("REQ-1207 walk078b ended: results.json not read, App not deleted", got)


if __name__ == "__main__":
    unittest.main()
