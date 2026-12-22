import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1361(self):
        self.assertEqual(sweep.redispatch_name("fixw05links"), "fixw05links2")
        self.assertEqual(sweep.redispatch_name("fixw05links2"), "fixw05links3")


if __name__ == "__main__":
    unittest.main()
