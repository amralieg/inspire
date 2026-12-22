import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import decision_policy as sweep

class T(unittest.TestCase):
    def test_req_413(self):
        self.assertEqual(sweep.missed_tables(["a", "b", "c"], ["a"]), ["b", "c"])
        self.assertEqual(sweep.missed_tables(["a"], ["a", "x"]), [])


if __name__ == "__main__":
    unittest.main()
