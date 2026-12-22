import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from conduct_check import sweep_violations, due_violations, merge_violations

NOW = "2026-12-14T13:40:00Z"


class Conduct(unittest.TestCase):
    def test_a_done_builder_left_over_ten_minutes_is_flagged_and_an_acted_one_is_not(self):
        late = {"id": "b1", "state": "DONE", "since": "2026-12-14T13:20:00Z"}
        acted = dict(late, id="b2", acted_at="2026-12-14T13:25:00Z")
        fresh = {"id": "b3", "state": "BLOCKED", "since": "2026-12-14T13:35:00Z"}
        self.assertEqual(sweep_violations([late, acted, fresh], NOW), ["b1: DONE for over 10 min with no action"])

    def test_a_paused_sweep_is_flagged(self):
        self.assertEqual(sweep_violations([{"id": "b1", "state": "RUNNING", "paused": True}], NOW), ["b1: paused, a sweep never pauses"])

    def test_a_passed_due_without_status_is_flagged_and_a_met_one_is_not(self):
        items = [{"row": "REQ-1", "due": "2026-12-14T13:30:00Z"}, {"row": "REQ-2", "due": "2026-12-14T13:30:00Z", "done_at": "2026-12-14T13:29:00Z"},
                 {"row": "REQ-3", "due": "2026-12-14T14:30:00Z"}]
        self.assertEqual(due_violations(items, NOW), ["REQ-1: due 2026-12-14T13:30:00Z passed with no status"])

    def test_a_clean_ci_branch_not_merged_in_ten_minutes_is_flagged(self):
        branches = [{"id": "grantfix", "ci_clean_at": "2026-12-14T13:20:00Z"}, {"id": "done", "ci_clean_at": "2026-12-14T13:20:00Z", "merged": True}]
        self.assertEqual(merge_violations(branches, NOW), ["grantfix: CI clean since 2026-12-14T13:20:00Z and not merged"])


if __name__ == "__main__":
    unittest.main()
