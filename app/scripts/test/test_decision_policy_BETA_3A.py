import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_BETA_3A(self):
        self.assertEqual(sweep.ai_function(True), "beta")
        self.assertEqual(sweep.ai_function(False), "ai_query")


if __name__ == "__main__":
    unittest.main()
