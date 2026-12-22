import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1316_a_waiting_builder_is_closed_like_a_done_one(self):
        self.assertEqual(sweep.status({"state": "waiting"}, 0), "WAITING")
        self.assertEqual(sweep.action({"state": "WAITING"}, 0), "close")


if __name__ == "__main__":
    unittest.main()
