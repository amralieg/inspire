import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1368(self):
        g = sweep.InFlight()
        self.assertEqual(g.begin("s"), 200)
        self.assertEqual(g.begin("s"), 409)
        g.end("s")
        self.assertEqual(g.begin("s"), 200)


if __name__ == "__main__":
    unittest.main()
