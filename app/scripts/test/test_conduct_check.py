import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from conduct_check import check

NOW = "2026-12-14T11:05:00Z"


class ConductCheck(unittest.TestCase):
    def test_req0927_a_row_past_its_due_time_is_flagged(self):
        beat = {"now": NOW, "milestones": [{"id": "REQ-608", "due": "2026-12-14T11:00:00Z"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("REQ-608", check(beat)[0])

    def test_req0927_done_blocked_or_not_yet_due_rows_pass(self):
        beat = {"now": NOW, "milestones": [
            {"id": "A", "due": "2026-12-14T11:00:00Z", "done": True},
            {"id": "B", "due": "2026-12-14T11:00:00Z", "blocker": "CI queue"},
            {"id": "C", "due": "2026-12-14T12:00:00Z"}]}
        self.assertEqual(check(beat), [])

    def test_req0932_fewer_live_builders_than_wanted_with_open_rows_is_flagged(self):
        beat = {"now": NOW, "builders": [{"state": "live"}] * 4 + [{"state": "done"}], "open_rows": 9}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("4 builders live", check(beat)[0])

    def test_req0932_six_live_builders_or_no_open_work_passes(self):
        self.assertEqual(check({"now": NOW, "builders": [{"state": "live"}] * 6, "open_rows": 9}), [])
        self.assertEqual(check({"now": NOW, "builders": [], "open_rows": 0}), [])

    def test_req0933_a_beat_that_omits_a_milestone_date_is_flagged(self):
        beat = {"now": NOW, "beat_text": "all quiet", "milestones": [{"id": "X", "due": "2026-12-14T12:00:00Z", "done": True}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("REQ-0933", check(beat)[0])

    def test_req0933_a_beat_that_posts_every_date_passes(self):
        beat = {"now": NOW, "beat_text": "X due 2026-12-14T12:00:00Z", "milestones": [{"id": "X", "due": "2026-12-14T12:00:00Z", "done": True}]}
        self.assertEqual(check(beat), [])

    def test_req0935_a_green_lane_that_is_not_merged_is_flagged(self):
        beat = {"now": NOW, "lanes": [{"name": "fixgen", "ci": "green", "merged": False}, {"name": "bubble", "ci": "red", "merged": False}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("fixgen", check(beat)[0])

    def test_req0935_a_merged_green_lane_passes(self):
        self.assertEqual(check({"now": NOW, "lanes": [{"name": "fixgen", "ci": "green", "merged": True}]}), [])

    def test_req0936_a_lane_past_its_deadline_unmerged_without_a_blocker_is_flagged(self):
        beat = {"now": "2026-12-14T11:30:00Z", "lanes": [{"name": "infographic", "ci": "red", "merged": False, "due": "2026-12-14T11:30:00Z"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("infographic", check(beat)[0])

    def test_req0936_merged_blocked_or_early_lanes_pass(self):
        lanes = [{"name": "a", "merged": True, "due": "2026-12-14T11:00:00Z"},
                 {"name": "b", "merged": False, "blocker": "CI queue", "due": "2026-12-14T11:00:00Z"},
                 {"name": "c", "merged": False, "due": "2026-12-14T12:00:00Z"}]
        self.assertEqual(check({"now": "2026-12-14T11:30:00Z", "lanes": lanes}), [])

    def test_req0940_a_rerun_queued_while_a_host_is_idle_is_flagged(self):
        beat = {"now": NOW, "idle_hosts": 1, "reruns": [{"name": "walk 1280x800", "state": "queued"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("walk 1280x800", check(beat)[0])

    def test_req0940_a_running_rerun_or_no_idle_host_passes(self):
        self.assertEqual(check({"now": NOW, "idle_hosts": 1, "reruns": [{"name": "w", "state": "running"}]}), [])
        self.assertEqual(check({"now": NOW, "idle_hosts": 0, "reruns": [{"name": "w", "state": "queued"}]}), [])

    def test_req1022_unacted_done_is_flagged(self):
        beat = {"now": NOW, "builders": [{"name": "w1", "state": "done", "acted": False}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("w1", " ".join(check(beat)))

    def test_req1022_unacted_done_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "builders": [{"name": "w1", "state": "done", "acted": True}, {"name": "w2", "state": "live"}]}), [])

    def test_req1023_unacted_blocked_is_flagged(self):
        beat = {"now": NOW, "builders": [{"name": "w3", "state": "blocked", "acted": False}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("w3", " ".join(check(beat)))

    def test_req1023_unacted_blocked_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "builders": [{"name": "w3", "state": "blocked", "acted": True}]}), [])

    def test_req1024_unacted_stalled_is_flagged(self):
        beat = {"now": NOW, "builders": [{"name": "w4", "state": "stalled", "acted": False}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("w4", " ".join(check(beat)))

    def test_req1024_unacted_stalled_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "builders": [{"name": "w4", "state": "stalled", "acted": True}]}), [])

    def test_req1025_paused_loop_is_flagged(self):
        beat = {"now": NOW, "selfwake": "paused"}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("never pause", " ".join(check(beat)))

    def test_req1025_paused_loop_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "selfwake": "running"}), [])

    def test_req1029_sweep_overdue_is_flagged(self):
        beat = {"now": NOW, "last_sweep": "2026-12-14T10:30:00Z"}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("min ago", " ".join(check(beat)))

    def test_req1029_sweep_overdue_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "last_sweep": "2026-12-14T11:00:00Z"}), [])

    def test_req1030_sweep_not_scout_is_flagged(self):
        beat = {"now": NOW, "sweep_model": "claude-opus-5-5"}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("opus", " ".join(check(beat)))

    def test_req1030_sweep_not_scout_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "sweep_model": "claude-haiku-5-5"}), [])

    def test_req1031_sweep_split_is_flagged(self):
        beat = {"now": NOW, "sweeps_this_tick": 3}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("3 sweeps", " ".join(check(beat)))

    def test_req1031_sweep_split_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "sweeps_this_tick": 1}), [])

    def test_req1026_report_missing_is_flagged(self):
        beat = {"now": NOW, "reports": [{"name": "walk800c", "state": "running", "due": "2026-12-14T11:00:00Z"}, {"name": "walk900", "state": "blocked", "due": "2026-12-14T11:00:00Z"}]}
        self.assertEqual(len(check(beat)), 2)
        self.assertIn("walk800c", " ".join(check(beat)))

    def test_req1026_report_missing_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "reports": [{"name": "a", "state": "done", "due": "2026-12-14T11:00:00Z"}, {"name": "b", "state": "blocked", "cause": "queue", "new_due": "2026-12-14T12:00:00Z", "due": "2026-12-14T11:00:00Z"}, {"name": "c", "state": "running", "due": "2026-12-14T12:00:00Z"}]}), [])

    def test_req1027_idle_slots_unfilled_is_flagged(self):
        beat = {"now": NOW, "open_rows": 4, "builders_wanted": 0, "hosts": [{"name": "w11", "idle_slots": 2}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("w11", " ".join(check(beat)))

    def test_req1027_idle_slots_unfilled_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "open_rows": 0, "hosts": [{"name": "w11", "idle_slots": 2}]}), [])

    def test_req1028_eta_cause_missing_is_flagged(self):
        beat = {"now": NOW, "beat_text": "ETA moved", "eta_moves": [{"from": "13:00Z", "to": "15:30Z", "cause": "CI queue"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("15:30Z", " ".join(check(beat)))

    def test_req1028_eta_cause_missing_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "beat_text": "ETA moved: CI queue", "eta_moves": [{"from": "13:00Z", "to": "15:30Z", "cause": "CI queue"}]}), [])

    def test_req1032_first_beat_missing_is_flagged(self):
        beat = {"now": NOW, "first_beat_due": "2026-12-14T11:00:00Z"}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("first beat", " ".join(check(beat)))

    def test_req1032_first_beat_missing_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "first_beat_due": "2026-12-14T11:00:00Z", "first_beat_at": "2026-12-14T10:55:00Z"}), [])

    def test_req1033_report_extended_is_flagged(self):
        beat = {"now": NOW, "reports": [{"name": "walk800c", "state": "running", "due": "2026-12-14T13:00:00Z", "final_due": "2026-12-14T12:00:00Z"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("walk800c", " ".join(check(beat)))

    def test_req1033_report_extended_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "reports": [{"name": "walk800c", "state": "running", "due": "2026-12-14T12:00:00Z", "final_due": "2026-12-14T12:00:00Z"}]}), [])

    def test_req1435_rerun_waiting_after_gate_is_flagged(self):
        beat = {"now": NOW, "reruns": [{"name": "walkchip_build", "state": "waiting", "gate_runs_live": 0}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("walkchip_build", " ".join(check(beat)))

    def test_req1435_rerun_waiting_after_gate_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "reruns": [{"name": "walkchip_build", "state": "waiting", "gate_runs_live": 2}, {"name": "b", "state": "running", "gate_runs_live": 0}]}), [])

    def test_req1436_stray_run_is_flagged(self):
        beat = {"now": NOW, "runs": [{"id": "r9", "state": "running"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("r9", " ".join(check(beat)))

    def test_req1436_stray_run_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "runs": [{"id": "r9", "state": "running", "owner": "w1"}, {"id": "r8", "state": "done"}]}), [])

    def test_req1438_real_failure_unfixed_is_flagged(self):
        beat = {"now": NOW, "ci_triage": [{"sha": "2fad9c192", "class": "real"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("2fad9c192", " ".join(check(beat)))

    def test_req1438_real_failure_unfixed_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "ci_triage": [{"sha": "2fad9c192", "class": "real", "fix": "fix1394b"}, {"sha": "f72623785", "class": "clean"}]}), [])

    def test_req1439_cleanup_pending_after_runs_is_flagged(self):
        beat = {"now": NOW, "live_runs": 0, "cleanups": [{"name": "D-33", "state": "pending"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("D-33", " ".join(check(beat)))

    def test_req1439_cleanup_pending_after_runs_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "live_runs": 2, "cleanups": [{"name": "D-33", "state": "pending"}]}), [])

    def test_req1443_done_branch_unmerged_is_flagged(self):
        beat = {"now": NOW, "branches": [{"name": "fix/c91_rebase593", "state": "done", "ci": True}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("rebase593", " ".join(check(beat)))

    def test_req1443_done_branch_unmerged_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "branches": [{"name": "fix/x", "state": "done", "ci": True, "reviewed": True, "merged": True}]}), [])

    def test_req1444_coordinator_silent_is_flagged(self):
        beat = {"now": NOW, "coordinators": [{"name": "C92", "state": "running", "last_activity": "2026-12-14T09:00:00Z"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("C92", " ".join(check(beat)))

    def test_req1444_coordinator_silent_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "coordinators": [{"name": "C93", "state": "running", "last_activity": "2026-12-14T11:00:00Z"}]}), [])

    def test_req1456_ci_jobs_below_floor_is_flagged(self):
        beat = {"now": NOW, "profiles": [{"name": "my-uae", "active_ci": 2}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("my-uae", " ".join(check(beat)))

    def test_req1456_ci_jobs_below_floor_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "profiles": [{"name": "my-uae", "active_ci": 4}]}), [])

    def test_req1459_builders_below_open_work_is_flagged(self):
        beat = {"now": NOW, "open_feature_rows": 20, "open_high_issues": 15, "builders": [{"state": "live"}] }
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("28", " ".join(check(beat)))

    def test_req1459_builders_below_open_work_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "open_feature_rows": 1, "open_high_issues": 1, "builders": [{"state": "live"}, {"state": "live"}]}), [])

    def test_req1334_partial_relay_open_is_flagged(self):
        beat = {"now": NOW, "relays": [{"name": "fix806d", "partial": True}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("fix806d", " ".join(check(beat)))

    def test_req1334_partial_relay_open_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "relays": [{"name": "fix806d", "partial": True, "remainder_queued": True}]}), [])

    def test_req0821_ttfuc_not_faster_is_flagged(self):
        beat = {"now": NOW, "ttfuc": {"median": 484, "p90": 587, "prior_median": 207}}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("484", " ".join(check(beat)))

    def test_req0821_ttfuc_not_faster_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "ttfuc": {"median": 180, "p90": 400, "prior_median": 207}}), [])

    def test_req0841_rerun_blocked_app_free_is_flagged(self):
        beat = {"now": NOW, "app_free": True, "reruns": [{"name": "mvpfix7b", "state": "failed_403"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("mvpfix7b", " ".join(check(beat)))

    def test_req0841_rerun_blocked_app_free_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "app_free": False, "reruns": [{"name": "mvpfix7b", "state": "failed_403"}]}), [])

    def test_req1111_blocked_walk_not_redispatched_is_flagged(self):
        beat = {"now": NOW, "walks": [{"name": "walk506d", "state": "blocked", "diagnosing": True}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("walk506d", " ".join(check(beat)))

    def test_req1111_blocked_walk_not_redispatched_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "walks": [{"name": "walk506d", "state": "blocked", "redispatched": True, "diagnosing": True}]}), [])

    def test_req1121_blocked_walk_undiagnosed_is_flagged(self):
        beat = {"now": NOW, "walks": [{"name": "walk593e", "state": "failed", "redispatched": True}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("walk593e", " ".join(check(beat)))

    def test_req1121_blocked_walk_undiagnosed_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "walks": [{"name": "walk593e", "state": "failed", "redispatched": True, "diagnosing": True}]}), [])

    def test_req1123_fixture_revoked_after_start_is_flagged(self):
        beat = {"now": NOW, "walks": [{"name": "walk593f", "started_at": "2026-12-14T11:00:00Z", "fixture_revoked_at": "2026-12-14T11:01:00Z"}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("walk593f", " ".join(check(beat)))

    def test_req1123_fixture_revoked_after_start_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "walks": [{"name": "walk593g", "started_at": "2026-12-14T11:00:00Z", "fixture_revoked_at": "2026-12-14T10:59:00Z"}]}), [])

    def test_req1146_decision_unrecorded_is_flagged(self):
        beat = {"now": NOW, "builders": [{"name": "fixdashparam", "state": "blocked", "decision_needed": True}]}
        self.assertEqual(len(check(beat)), 1)
        self.assertIn("fixdashparam", " ".join(check(beat)))

    def test_req1146_decision_unrecorded_passes_when_compliant(self):
        self.assertEqual(check({"now": NOW, "builders": [{"name": "fixdashparam", "state": "blocked", "decision_needed": True, "decision_id": "D-C80-01"}]}), [])
