import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import walk_policy as sweep

class T(unittest.TestCase):
    def test_req_1415(self):
        ok = {"results": {"1440x900": "PASS", "1280x800": "PASS"}, "console_errors": 0, "http_errors": 0}
        self.assertTrue(sweep.clean_walk(ok))
        self.assertFalse(sweep.clean_walk({**ok, "http_errors": 2}))
        self.assertFalse(sweep.clean_walk({"results": ok["results"]}))


if __name__ == "__main__":
    unittest.main()
