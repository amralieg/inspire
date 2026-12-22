import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1215(self):
        self.assertEqual(sweep.continuation(["discover", "walk004b", "buildmvp"], ["discover"]), ["walk004b", "buildmvp"])


if __name__ == "__main__":
    unittest.main()
