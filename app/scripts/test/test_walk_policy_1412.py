import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1412(self):
        self.assertEqual(sweep.chips_answered([{"answer": "a"}, {"answer": ""}, {"answer": "c"}]), "2/3 chips answered")


if __name__ == "__main__":
    unittest.main()
