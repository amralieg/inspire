import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0942_every_done_blocked_or_stalled_builder_gets_an_action(self):
        self.assertEqual(sweep.action({"state": "DONE"}, 0), "close")
        self.assertEqual(sweep.action({"state": "BLOCKED"}, 0), "escalate")
        self.assertEqual(sweep.action({"state": "run", "last_push": 0}, 5000), "resume")
        self.assertIsNone(sweep.action({"state": "run", "last_push": 4990}, 5000))


if __name__ == "__main__":
    unittest.main()
