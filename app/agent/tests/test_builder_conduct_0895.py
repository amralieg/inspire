import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts"))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0895(self):
        self.assertEqual(sweep.deadline_report(True, "", ""), "on dev")
        self.assertEqual(sweep.deadline_report(False, "lint", "b7"), "failing step lint, fix builder b7")
        self.assertEqual(sweep.deadline_report(False, "", ""), "failing step unknown, fix builder none")


if __name__ == "__main__":
    unittest.main()
