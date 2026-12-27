import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1313_close_the_session_and_report_ci_with_the_fast_forward_minute(self):
        self.assertEqual(sweep.close_plan("c85", "green"), {"close": "c85", "ci": "green", "fast_forward_at": ":03"})
        self.assertEqual(sweep.close_plan("c85", None)["ci"], "unknown")


if __name__ == "__main__":
    unittest.main()
