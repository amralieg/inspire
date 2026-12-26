import os, sys, unittest
from datetime import datetime, timezone
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from builder_slots import slots_to_fill
from due_report import overdue
from grant_walk_identity import answers_grant_plan
from land_ready import ready_to_land


def fake_get(table):
    import json
    def get(url, token):
        sha = url.split("/commits/")[1].split("/")[0]
        return 200, {}, json.dumps({"check_runs": table[sha]})
    return get


class LaneOps(unittest.TestCase):
    def test_slots_keep_six_busy(self):
        self.assertEqual(slots_to_fill(4, 10), 2)
        self.assertEqual(slots_to_fill(6, 10), 0)
        self.assertEqual(slots_to_fill(1, 2), 2)

    def test_overdue_lists_only_past_due(self):
        now = datetime(2026, 12, 14, 13, 20, tzinfo=timezone.utc)
        self.assertEqual(overdue(["REQ-608 due 13:15Z", "REQ-800 due 13:30Z"], now), ["REQ-608"])

    def test_answers_grant_is_one_table_only(self):
        self.assertEqual(answers_grant_plan("sp", "c.s.t"), ["GRANT SELECT ON TABLE c.s.t TO `sp`", "GRANT MODIFY ON TABLE c.s.t TO `sp`"])

    def test_land_only_clean_ci(self):
        ok = [{"name": "a", "status": "completed", "conclusion": "success"}]
        bad = [{"name": "a", "status": "completed", "conclusion": "failure"}]
        self.assertEqual(ready_to_land("o/r", ["g", "b"], None, fake_get({"g": ok, "b": bad})), (["g"], {"b": "FAIL"}))


if __name__ == "__main__":
    unittest.main()
