import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1314_refill_reports_ci_and_mvp_status_and_never_hides_a_missing_one(self):
        self.assertEqual(sweep.checks_line({"id": "7", "state": "SUCCESS"}, {"id": "9", "state": "RUNNING"}), "CI 7: SUCCESS; MVP 9: RUNNING")
        self.assertEqual(sweep.checks_line({}, {}), "CI unknown: unknown; MVP unknown: unknown")


if __name__ == "__main__":
    unittest.main()
