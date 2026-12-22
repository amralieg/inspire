import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0897(self):
        self.assertTrue(sweep.burn_ok(16, 1))
        self.assertFalse(sweep.burn_ok(17, 1))
        self.assertTrue(sweep.burn_ok(30, 2))


if __name__ == "__main__":
    unittest.main()
