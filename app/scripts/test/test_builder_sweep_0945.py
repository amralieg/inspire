import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0945_each_builder_reports_its_last_push(self):
        self.assertEqual(sweep.line({"id": "b1", "state": "run", "last_push": 4900}, 5000), "b1: LIVE, last push 100s ago")
        self.assertEqual(sweep.line({"id": "b2", "state": "DONE", "last_push": 4000}, 5000), "b2: DONE, last push 1000s ago, close")


if __name__ == "__main__":
    unittest.main()
