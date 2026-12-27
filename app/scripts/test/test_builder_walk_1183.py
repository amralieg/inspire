import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1183(self):
        self.assertTrue(sweep.restart_needed("STARTING", "WAITING"))
        self.assertFalse(sweep.restart_needed("RUNNING", "WAITING"))

    def test_req_1183_action_restarts_a_walk_waiting_on_a_starting_app(self):
        b = {"id": "w", "state": "WAITING", "app_state": "STARTING"}
        self.assertEqual(sweep.action(b, 0), "restart")
        self.assertEqual(sweep.action(dict(b, app_state="RUNNING"), 0), "close")


if __name__ == "__main__":
    unittest.main()
