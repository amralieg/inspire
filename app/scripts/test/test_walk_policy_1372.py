import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1372(self):
        self.assertTrue(sweep.walk_pass({"1440x900": "PASS", "1280x800": "pass"}))
        self.assertFalse(sweep.walk_pass({"1440x900": "PASS"}))


if __name__ == "__main__":
    unittest.main()
