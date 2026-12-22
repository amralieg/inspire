import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_1207(self):
        self.assertEqual(sweep.after_walk("results.json", "app1", True), ["read results.json", "delete app app1"])
        self.assertEqual(sweep.after_walk("results.json", "app1", False), [])


if __name__ == "__main__":
    unittest.main()
