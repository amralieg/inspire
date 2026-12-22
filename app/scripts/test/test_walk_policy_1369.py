import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1369(self):
        self.assertEqual(sweep.verdict_wording("Medium", "READ METADATA"), "Medium READ METADATA verdict")
        self.assertEqual(sweep.verdict_wording("High", "READ METADATA"), "READ METADATA verdict")


if __name__ == "__main__":
    unittest.main()
