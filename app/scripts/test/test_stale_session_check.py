import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from stale_session_check import stale, main


class StaleSessionCheck(unittest.TestCase):
    def test_req_1444_running_session_with_no_activity_is_flagged(self):
        now = "2026-12-16T04:15:00Z"
        quiet = {"id": "c92", "status": "running", "last_activity": "2026-12-16T03:03:00Z"}
        live = {"id": "c93", "status": "running", "last_activity": "2026-12-16T04:10:00Z"}
        done = {"id": "c91", "status": "archived", "last_activity": "2026-12-16T01:00:00Z"}
        self.assertEqual(len(stale([quiet, live, done], now)), 1)
        self.assertIn("c92", stale([quiet, live, done], now)[0])
        self.assertEqual(stale([live, done], now), [])

    def test_main_exit_code(self):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump({"now": "2026-12-16T04:15:00Z", "sessions": [{"id": "c92", "status": "running", "last_activity": "2026-12-16T03:03:00Z"}]}, f)
        try:
            self.assertEqual(main(["x", f.name]), 1)
        finally:
            os.unlink(f.name)


if __name__ == "__main__":
    unittest.main()
