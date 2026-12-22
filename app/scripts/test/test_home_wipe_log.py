import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from home_wipe_log import record


class HomeWipeLog(unittest.TestCase):
    def test_req_0986_one_line_names_who_wiped_home(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "log")
            record(p, "w10", "cleanup", "sweeper", "t1")
            record(p, "w10", None, None, "t2")
            rows = [json.loads(x) for x in open(p)]
            self.assertEqual(len(rows), 2)
            self.assertEqual((rows[0]["actor"], rows[1]["cause"]), ("sweeper", "unknown"))


if __name__ == "__main__":
    unittest.main()
