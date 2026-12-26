import os, sys, unittest
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts"))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0891(self):
        self.assertEqual(sweep.merge_report("success", "abc123"), "merge dev abc123")
        self.assertIsNone(sweep.merge_report("RUNNING", "abc123"))
        self.assertIsNone(sweep.merge_report("SUCCESS", ""))


if __name__ == "__main__":
    unittest.main()
