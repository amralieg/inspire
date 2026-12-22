import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0893(self):
        self.assertTrue(sweep.clock_skew(1000 + 960, 1000))
        self.assertFalse(sweep.clock_skew(1030, 1000))


if __name__ == "__main__":
    unittest.main()
