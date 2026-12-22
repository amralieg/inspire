import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_SL_3A(self):
        self.assertTrue(sweep.parked("REQ-209", True))
        self.assertFalse(sweep.parked("REQ-209", False))
        self.assertFalse(sweep.parked("REQ-1", True))


if __name__ == "__main__":
    unittest.main()
