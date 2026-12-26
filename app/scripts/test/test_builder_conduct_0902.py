import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0902(self):
        self.assertEqual(sweep.bundled([{"sha": "a", "lanes": ["x", "y"]}, {"sha": "b", "lanes": ["x"]}]), ["a"])


if __name__ == "__main__":
    unittest.main()
