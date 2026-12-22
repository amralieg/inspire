import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1422(self):
        self.assertFalse(sweep.next_enabled(["a", "b"], ["b"]))
        self.assertTrue(sweep.next_enabled(["a", "b", "c"], ["c"]))


if __name__ == "__main__":
    unittest.main()
