import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_595(self):
        self.assertEqual([i["id"] for i in sweep.sort_by_value([{"id": "a", "value": 1}, {"id": "b", "value": 9}, {"id": "c"}])], ["b", "a", "c"])
        self.assertEqual(sweep.build_label(["ok", "failed"]), "Build 1 MVP")
        self.assertEqual(sweep.build_label(["failed", "failed"]), "Try again")


if __name__ == "__main__":
    unittest.main()
