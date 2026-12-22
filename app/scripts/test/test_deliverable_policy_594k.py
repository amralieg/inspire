import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_594k(self):
        self.assertEqual(sweep.saved_vs_consultant(10, 50), {"saved": 40.0, "consultant": 50.0})
        self.assertEqual(sweep.saved_vs_consultant(60, 50)["saved"], 0.0)


if __name__ == "__main__":
    unittest.main()
