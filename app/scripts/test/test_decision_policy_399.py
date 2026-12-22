import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_399(self):
        self.assertEqual(sweep.explain_target("explain"), "in_place")
        self.assertEqual(sweep.explain_target("ask"), "genie_panel")


if __name__ == "__main__":
    unittest.main()
