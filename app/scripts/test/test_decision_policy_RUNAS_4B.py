import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_RUNAS_4B(self):
        self.assertEqual(sweep.run_identity("schema", "inst", "u1"), {"run_as": "inst", "any_app_user_may_start": True})
        self.assertEqual(sweep.run_identity("full", "inst", "u1")["run_as"], "u1")


if __name__ == "__main__":
    unittest.main()
