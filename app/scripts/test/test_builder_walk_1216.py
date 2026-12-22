import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1216(self):
        self.assertEqual(sweep.cleanup_after_rerun("a", "f", "done"), ["delete app a", "delete folder f"])
        self.assertEqual(sweep.cleanup_after_rerun("a", "f", "WAITING"), [])


if __name__ == "__main__":
    unittest.main()
