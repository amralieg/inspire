import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import deliverable_policy as sweep

class T(unittest.TestCase):
    def test_req_593e(self):
        self.assertEqual(sweep.profile_tables(["a", "c"], ["a", "b", "c"]), ["a", "c"])
        self.assertEqual(sweep.profile_tables([], ["a"]), [])


if __name__ == "__main__":
    unittest.main()
