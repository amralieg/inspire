import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1203(self):
        self.assertEqual(sweep.missing_rows(["REQ-1", "REQ-2"], ["REQ-1"]), ["REQ-2"])
        self.assertEqual(sweep.missing_rows(["REQ-1"], ["REQ-1"]), [])

    def test_report_lists_missing_rows(self):
        out = sweep.report({"reqs": ["REQ-1", "REQ-2"], "ledger_ids": ["REQ-1"]}, 0)
        self.assertIn("no ledger row: REQ-2", out)
        self.assertNotIn("no ledger row: REQ-1", out)


if __name__ == "__main__":
    unittest.main()
