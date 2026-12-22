import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1418(self):
        self.assertTrue(sweep.clips(1280, 1300))
        self.assertFalse(sweep.clips(1280, 1280))


if __name__ == "__main__":
    unittest.main()
