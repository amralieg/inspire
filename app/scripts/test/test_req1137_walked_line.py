import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import coord_status
import conduct_check


class T(unittest.TestCase):
    def test_req_1137_walked_progress_line(self):
        self.assertEqual(coord_status.walked_line([{"walked": False}] * 5), "0 of 5 rows walked")
        self.assertEqual(coord_status.walked_line([{"walked": True}, {"walked": False}]), "1 of 2 rows walked")

    def test_req_1137_conduct_info_reports_rows_walked(self):
        rows = [{"session": "s", "row": "r1", "state": "Finished", "walked": True}, {"session": "s", "row": "r2", "state": "Finished"}]
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "state.json"), "w") as f:
                json.dump({"finished": rows}, f)
            lines = conduct_check.info(d)
        self.assertIn("info: 1 of 2 rows walked", lines)


if __name__ == "__main__":
    unittest.main()
