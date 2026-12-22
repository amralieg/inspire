import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0941_status_names_done_blocked_stalled_live(self):
        self.assertEqual(sweep.status({"state": "done"}, 0), "DONE")
        self.assertEqual(sweep.status({"state": "BLOCKED"}, 0), "BLOCKED")
        self.assertEqual(sweep.status({"state": "run", "last_push": 0}, 5000), "STALLED")
        self.assertEqual(sweep.status({"state": "run", "last_push": 4900}, 5000), "LIVE")


if __name__ == "__main__":
    unittest.main()
