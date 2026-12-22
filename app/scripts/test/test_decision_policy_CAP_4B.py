import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_CAP_4B(self):
        self.assertIsNone(sweep.share_cap("t"))


if __name__ == "__main__":
    unittest.main()
