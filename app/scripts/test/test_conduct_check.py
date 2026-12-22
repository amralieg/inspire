import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as cc


class Idle(unittest.TestCase):
    def test_flags_open_idle(self):
        d = {"limit_min": 10, "sessions": [{"id": "b1", "state": "idle", "idle_min": 52}]}
        self.assertEqual(cc.RULES["idle"](d), ["idle-open b1 52m"])

    def test_keeps_closed_or_busy(self):
        d = {"limit_min": 10, "sessions": [{"id": "b1", "state": "idle", "idle_min": 52, "closed": True},
                                           {"id": "b2", "state": "running", "idle_min": 99}]}
        self.assertEqual(cc.RULES["idle"](d), [])


class Merge(unittest.TestCase):
    def test_flags_missed_deadline_without_reason(self):
        d = {"now": 100, "lanes": [{"id": "L1", "due": 50}]}
        self.assertEqual(cc.RULES["merge"](d), ["merge-overdue L1"])

    def test_keeps_merged_reasoned_or_future(self):
        d = {"now": 100, "lanes": [{"id": "a", "due": 50, "merged": True}, {"id": "b", "due": 50, "reason": "blocked"},
                                   {"id": "c", "due": 150}]}
        self.assertEqual(cc.RULES["merge"](d), [])


class Issues(unittest.TestCase):
    def test_flags_lowercase_class_and_undercount(self):
        d = {"rows": [{"id": "i1", "class": "issue", "severity": "Critical"},
                      {"id": "i2", "class": "Issue", "severity": "High"}], "reported": {"High": 1}}
        out = cc.RULES["issues"](d)
        self.assertIn("non-canonical-class i1 issue", out)
        self.assertIn("count-mismatch reported={'High': 1} actual={'Critical': 1, 'High': 1}", out)

    def test_keeps_matching(self):
        d = {"rows": [{"id": "i2", "class": "Issue", "severity": "High"}], "reported": {"High": 1}}
        self.assertEqual(cc.RULES["issues"](d), [])


class Ci(unittest.TestCase):
    def test_flags_missing_runs(self):
        d = {"head": "h1", "baseline": "b1", "ci_runs": []}
        self.assertEqual(cc.RULES["ci"](d), ["no-ci-run head=h1", "no-baseline-run baseline=b1"])

    def test_keeps_both_present(self):
        d = {"head": "h1", "baseline": "b1", "ci_runs": ["h1", "b1"]}
        self.assertEqual(cc.RULES["ci"](d), [])


class Scout(unittest.TestCase):
    def test_flags_inline_batch_of_three(self):
        d = {"batches": [{"id": "t1", "n": 3, "via": "inline"}]}
        self.assertEqual(cc.RULES["scout"](d), ["inline-batch t1 n=3"])

    def test_keeps_scout_and_small(self):
        d = {"batches": [{"id": "a", "n": 5, "via": "scout"}, {"id": "b", "n": 2, "via": "inline"}]}
        self.assertEqual(cc.RULES["scout"](d), [])


class Burn(unittest.TestCase):
    def test_flags_builders_while_over_ceiling(self):
        d = {"burn_per_h": 20, "ceiling_per_h": 16, "builders_started_while_red": 2}
        self.assertEqual(cc.RULES["burn"](d), ["builders-started-over-ceiling n=2 burn=20"])

    def test_keeps_under_ceiling_or_none_started(self):
        self.assertEqual(cc.RULES["burn"]({"burn_per_h": 10, "builders_started_while_red": 3}), [])
        self.assertEqual(cc.RULES["burn"]({"burn_per_h": 20, "builders_started_while_red": 0}), [])


class Beat(unittest.TestCase):
    def test_flags_unlabelled_and_missing(self):
        d = {"beat": {"builders": [{"id": "b1", "req": "REQ-1"}]}, "live_builders": ["b1", "b2"]}
        self.assertEqual(cc.RULES["beat"](d), ["beat-builder-unlabelled b1", "beat-builder-missing b2"])

    def test_keeps_complete_beat(self):
        d = {"beat": {"builders": [{"id": "b1", "req": "REQ-1", "kind": "issue"}]}, "live_builders": ["b1"]}
        self.assertEqual(cc.RULES["beat"](d), [])


class Selfwake(unittest.TestCase):
    def test_flags_verdict_on_young_launch(self):
        d = {"min_age_min": 10, "checks": [{"id": "l1", "age_min": 3, "verdict": "stalled"}]}
        self.assertEqual(cc.RULES["selfwake"](d), ["young-launch-judged l1 age=3m"])

    def test_keeps_old_or_pending(self):
        d = {"min_age_min": 10, "checks": [{"id": "a", "age_min": 30, "verdict": "stalled"},
                                           {"id": "b", "age_min": 3, "verdict": "pending"}]}
        self.assertEqual(cc.RULES["selfwake"](d), [])


class Sweep(unittest.TestCase):
    def test_flags_unchecked_live_session(self):
        d = {"live": ["s1", "s2"], "sweep": {"checked": ["s1"]}}
        self.assertEqual(cc.RULES["sweep"](d), ["sweep-missed s2"])

    def test_keeps_full_sweep(self):
        d = {"live": ["s1"], "sweep": {"checked": ["s1", "x"]}}
        self.assertEqual(cc.RULES["sweep"](d), [])


class Rollover(unittest.TestCase):
    def test_flags_hand_off_without_successor(self):
        d = {"coordinators": [{"id": "C70", "hand_off_now": True}]}
        self.assertEqual(cc.RULES["rollover"](d), ["rollover-no-successor C70"])

    def test_keeps_successor_or_no_signal(self):
        d = {"coordinators": [{"id": "C70", "hand_off_now": True, "successor": "C71"}, {"id": "C72"}]}
        self.assertEqual(cc.RULES["rollover"](d), [])


class Handover(unittest.TestCase):
    def test_flags_missing_go_and_live_cron(self):
        d = {"handovers": [{"old": "C70", "new": "C71"}]}
        self.assertEqual(cc.RULES["handover"](d), ["handover-no-go C70", "handover-old-cron-live C70"])

    def test_keeps_complete(self):
        d = {"handovers": [{"old": "C70", "go_sent": True, "old_cron_deleted": True}]}
        self.assertEqual(cc.RULES["handover"](d), [])


class HandoverAck(unittest.TestCase):
    def test_flags_unacked_or_unclosed(self):
        d = {"handovers": [{"old": "C70", "go_sent": True, "go_ack": True}]}
        self.assertEqual(cc.RULES["handover_ack"](d), ["handover-incomplete C70"])

    def test_keeps_acked_and_closed(self):
        d = {"handovers": [{"old": "C70", "go_sent": True, "go_ack": True, "old_closed": True}]}
        self.assertEqual(cc.RULES["handover_ack"](d), [])


class Waiting(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["waiting"]({"builders": [{"id": "w3", "state": "waiting", "closed": True}]}), ["waiting-unhandled w3"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["waiting"]({"builders": [{"id": "w3", "state": "waiting", "closed": True, "next_dispatched": True}]}), [])


class RefillGap(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["refill_gap"]({"target": 14, "live": 12, "queued_briefs": 3}), ["refill-gap live=12 target=14 queued=3"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["refill_gap"]({"target": 14, "live": 14, "queued_briefs": 3}), [])


class FinishedOpen(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["finished_open"]({"builders": [{"id": "x", "state": "done"}]}), ["finished-not-closed x"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["finished_open"]({"builders": [{"id": "x", "state": "done", "closed": True}, {"id": "y", "state": "running"}]}), [])


class Trim(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["trim"]({"live": 16, "cap": 14, "lookups": [{"id": "l1", "model": "opus"}]}), ["over-cap live=16 cap=14", "lookup-not-haiku l1 model=opus"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["trim"]({"live": 14, "cap": 14, "lookups": [{"id": "l1", "model": "haiku"}]}), [])


class StatusFiles(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["status_files"]({"builders": [{"id": "b", "state": "running"}]}), ["no-status-file b"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["status_files"]({"builders": [{"id": "b", "state": "running", "status_file_checked": True}]}), [])


class Gated(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["gated"]({"runs": [{"id": "r1", "gates_followup": True}]}), ["gated-run-unwatched r1"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["gated"]({"runs": [{"id": "r1", "gates_followup": True, "watcher": "w"}, {"id": "r2"}]}), [])


class HandoffCounts(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["handoff_counts"]({"sent": {"builders": 11}, "received": {"builders": 10}}), ["handoff-counts-differ sent={'builders': 11} received={'builders': 10}", "handoff-no-go"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["handoff_counts"]({"sent": {"builders": 11}, "received": {"builders": 11}, "go_sent": True}), [])


class StaleCron(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["stale_cron"]({"old": "C90", "go_t": 5, "dispatches": [{"id": "d1", "by": "C90", "t": 9}]}), ["stale-dispatch d1"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["stale_cron"]({"old": "C90", "go_t": 5, "dispatches": [{"id": "d1", "by": "C90", "t": 3}, {"id": "d2", "by": "C91", "t": 9}]}), [])


class AckTakeover(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["ack_takeover"]({"took_over": ["a"], "old_builders": ["a", "b"], "watchers": True, "heartbeat": True}), ["takeover-builders-differ", "takeover-missing-refill"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["ack_takeover"]({"took_over": ["a"], "old_builders": ["a"], "watchers": True, "heartbeat": True, "refill": True}), [])


class ReceivedReply(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["received_reply"]({"handshakes": [{"new": "C93", "received": True}]}), ["received-without-go C93"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["received_reply"]({"handshakes": [{"new": "C93", "received": True, "go_sent": True}]}), [])


class GoAck(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["go_ack"]({"acks": [{"new": "C93", "cron_live": True}]}), ["go-ack-not-owning C93"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["go_ack"]({"acks": [{"new": "C93", "cron_live": True, "beat_posted": True}]}), [])


class Resume(unittest.TestCase):
    def test_flags(self):
        self.assertEqual(cc.RULES["resume"]({"handoff_check_ok": True, "cron_recreated": True}), ["resume-missing-queued_redispatched", "resume-missing-answered_first"])

    def test_keeps(self):
        self.assertEqual(cc.RULES["resume"]({"handoff_check_ok": True, "cron_recreated": True, "queued_redispatched": True, "answered_first": True}), [])
