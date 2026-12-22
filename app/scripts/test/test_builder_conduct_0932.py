import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import builder_sweep as sweep

class T(unittest.TestCase):
    def test_req_0932(self):
        live = [{"id": str(i), "state": "run", "last_push": 99} for i in range(4)]
        self.assertEqual(sweep.below_floor(live, 100), 2)
        self.assertEqual(sweep.below_floor(live * 2, 100), 0)


if __name__ == "__main__":
    unittest.main()
