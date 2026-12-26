import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1407(self):
        self.assertEqual(sweep.fixture_fault(["BROWSE"]), "fixture: signed-in user lacks BROWSE")
        self.assertIsNone(sweep.fixture_fault([]))


if __name__ == "__main__":
    unittest.main()
