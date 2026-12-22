import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1183(self):
        self.assertTrue(sweep.restart_needed("STARTING", "WAITING"))
        self.assertFalse(sweep.restart_needed("RUNNING", "WAITING"))


if __name__ == "__main__":
    unittest.main()
