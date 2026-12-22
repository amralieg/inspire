import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1214(self):
        self.assertEqual(sweep.blocked_on({"id": "w", "state": "WAITING"}, "generated App"), "w WAITING on generated App")
        self.assertIsNone(sweep.blocked_on({"id": "w", "state": "DONE"}, "x"))


if __name__ == "__main__":
    unittest.main()
