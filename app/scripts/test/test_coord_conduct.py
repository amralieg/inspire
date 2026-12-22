import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import coord_conduct


class Beat(unittest.TestCase):
    def test_beat_plus_merge_or_named_blocker(self):
        v = coord_conduct.beat_violation
        self.assertEqual(v(True, ["a"], ""), "")
        self.assertEqual(v(True, [], "run-9"), "")
        self.assertEqual(v(True, [], ""), "no merge and no blocking CI run named")
        self.assertEqual(v(False, ["a"], ""), "no beat posted")


class Followups(unittest.TestCase):
    def test_waiting_builder_needs_a_queued_followup(self):
        got = coord_conduct.missing_followups(["fix800c", "walk634t"], {"fix800c": ["fix800d"], "walk634t": []})
        self.assertEqual(got, ["walk634t"])


class Relay(unittest.TestCase):
    def test_done_report_must_be_relayed(self):
        self.assertEqual(coord_conduct.unrelayed_done(["walk527f", "x"], ["walk527f"]), ["x"])


class Remaining(unittest.TestCase):
    def test_waiting_row_lists_what_is_still_to_do(self):
        rows = [{"id": "a", "state": "WAITING", "remaining": ["App walk"]}, {"id": "b", "state": "WAITING", "remaining": []}, {"id": "c", "state": "DONE"}]
        self.assertEqual(coord_conduct.waiting_without_remaining(rows), ["b"])


class Denied(unittest.TestCase):
    def test_denied_steps_must_be_in_the_asks_script(self):
        self.assertEqual(coord_conduct.denied_not_escalated(["rm-g2", "rm-g3"], ["rm-g2"]), ["rm-g3"])


class Ended(unittest.TestCase):
    def test_ended_run_must_have_its_next_phase_dispatched(self):
        self.assertEqual(coord_conduct.ended_runs_without_dispatch(["v02", "v03"], ["v02"]), ["v03"])


class Go(unittest.TestCase):
    def test_go_must_be_acknowledged(self):
        self.assertEqual(coord_conduct.unacked_go(["g1", "g2"], ["g1"]), ["g2"])


class FastForward(unittest.TestCase):
    def test_dev_ff_needs_full_ci(self):
        self.assertEqual(coord_conduct.ff_without_full_ci(["m4", "m5"], ["m4"]), ["m5"])


class WaitingRelay(unittest.TestCase):
    def test_waiting_report_must_be_relayed(self):
        self.assertEqual(coord_conduct.unrelayed_waiting(["w22", "w23"], ["w22"]), ["w23"])


class Governor(unittest.TestCase):
    def test_missed_checkpoint_needs_status_and_cause(self):
        reqs = [{"id": "a", "missed": True}, {"id": "b", "missed": True}, {"id": "c", "missed": False}]
        ans = {"a": {"status": "s", "cause": "x"}, "b": {"status": "s"}, "c": {"status": "s"}}
        self.assertEqual(coord_conduct.unanswered_governor(reqs, ans), ["b"])


class Deadline(unittest.TestCase):
    def test_deadline_needs_close_refill_beat_and_eta(self):
        self.assertEqual(coord_conduct.deadline_misses(["s1"], 12, 14, False, False), ["idle sessions still open", "below the live target", "no first beat", "ETA not answered"])
        self.assertEqual(coord_conduct.deadline_misses([], 14, 14, True, True), [])


class RefillGaps(unittest.TestCase):
    def test_refill_reports_shortfall_and_unwatched_runs(self):
        self.assertEqual(coord_conduct.refill_gaps(12, 14, ["ci1", "mvp1"], ["ci1"]), {"short": 2, "unwatched": ["mvp1"]})
        self.assertEqual(coord_conduct.refill_gaps(14, 14, [], []), {"short": 0, "unwatched": []})


class Unchecked(unittest.TestCase):
    def test_merge_ci_and_mvp_run_must_be_checked(self):
        self.assertEqual(coord_conduct.unchecked_runs(["merge6-ci", "mvp"], ["mvp"]), ["merge6-ci"])


class Tick(unittest.TestCase):
    def test_tick_must_end_at_target(self):
        self.assertEqual(coord_conduct.tick_shortfall(13, 14), 1)
        self.assertEqual(coord_conduct.tick_shortfall(14, 14), 0)


class TickExcess(unittest.TestCase):
    def test_tick_must_not_exceed_target(self):
        self.assertEqual(coord_conduct.tick_excess(16, 14), 2)
        self.assertEqual(coord_conduct.tick_excess(14, 14), 0)


class Unclosed(unittest.TestCase):
    def test_finished_builders_must_be_closed(self):
        self.assertEqual(coord_conduct.unclosed_finished(["b1", "b2"], ["b1"]), ["b2"])


class StatusChecked(unittest.TestCase):
    def test_ci_and_mvp_status_must_both_be_checked(self):
        self.assertEqual(coord_conduct.status_unchecked(True, False), ["MVP"])
        self.assertEqual(coord_conduct.status_unchecked(True, True), [])


class Closable(unittest.TestCase):
    def test_done_blocked_waiting_builders_are_closable(self):
        bs = [{"id": "a", "state": "DONE"}, {"id": "b", "state": "RUNNING"}, {"id": "c", "state": "WAITING"}, {"id": "d", "state": "BLOCKED"}]
        self.assertEqual(coord_conduct.closable(bs), ["a", "c", "d"])


def run_cli(state):
    import json, subprocess, tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(state, f)
    p = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "coord_conduct.py"), f.name], capture_output=True, text=True)
    os.unlink(f.name)
    return p.returncode, json.loads(p.stdout)


class Cli1275(unittest.TestCase):
    def test_cli_flags_unacked_go(self):
        rc, out = run_cli({'received': ['g1', 'g2'], 'acked': ['g1']})
        self.assertEqual(rc, 1)
        self.assertEqual(out["unacked_go"], ['g2'])
        self.assertNotIn("unacked_go", run_cli({})[1])


class Cli1276(unittest.TestCase):
    def test_cli_flags_ff_without_full_ci(self):
        rc, out = run_cli({'ff_targets': ['dev'], 'full_ci_green': []})
        self.assertEqual(rc, 1)
        self.assertEqual(out["ff_without_full_ci"], ['dev'])
        self.assertNotIn("ff_without_full_ci", run_cli({})[1])


class Cli1277(unittest.TestCase):
    def test_cli_flags_unrelayed_waiting(self):
        rc, out = run_cli({'waiting_reports': ['w1', 'w2'], 'relayed': ['w2']})
        self.assertEqual(rc, 1)
        self.assertEqual(out["unrelayed_waiting"], ['w1'])
        self.assertNotIn("unrelayed_waiting", run_cli({})[1])


class Cli1281(unittest.TestCase):
    def test_cli_flags_unanswered_governor(self):
        rc, out = run_cli({'requests': [{'id': 'r1', 'missed': True}], 'answers': {'r1': {'status': 'ok'}}})
        self.assertEqual(rc, 1)
        self.assertEqual(out["unanswered_governor"], ['r1'])
        self.assertNotIn("unanswered_governor", run_cli({})[1])


class Cli1289(unittest.TestCase):
    def test_cli_flags_deadline_misses(self):
        rc, out = run_cli({'live': 13, 'target': 14, 'idle_open': True})
        self.assertEqual(rc, 1)
        self.assertEqual(out["deadline_misses"], ['idle sessions still open', 'below the live target'])
        self.assertNotIn("deadline_misses", run_cli({})[1])


class Cli1297(unittest.TestCase):
    def test_cli_flags_refill_gaps(self):
        rc, out = run_cli({'live': 13, 'target': 14, 'running_runs': ['ci', 'mvp'], 'watchers': ['mvp']})
        self.assertEqual(rc, 1)
        self.assertEqual(out["refill_gaps"], {'short': 1, 'unwatched': ['ci']})
        self.assertNotIn("refill_gaps", run_cli({})[1])


class Cli1301(unittest.TestCase):
    def test_cli_flags_unchecked_runs(self):
        rc, out = run_cli({'required': ['merge-ci', 'mvp'], 'checked': ['mvp']})
        self.assertEqual(rc, 1)
        self.assertEqual(out["unchecked_runs"], ['merge-ci'])
        self.assertNotIn("unchecked_runs", run_cli({})[1])


class Cli1303(unittest.TestCase):
    def test_cli_flags_tick_shortfall(self):
        rc, out = run_cli({'live_after_tick': 13, 'target': 14})
        self.assertEqual(rc, 1)
        self.assertEqual(out["tick_shortfall"], 1)
        self.assertNotIn("tick_shortfall", run_cli({})[1])


class Cli1307(unittest.TestCase):
    def test_cli_flags_tick_excess(self):
        rc, out = run_cli({'live_after_tick': 16, 'target': 14})
        self.assertEqual(rc, 1)
        self.assertEqual(out["tick_excess"], 2)
        self.assertNotIn("tick_excess", run_cli({})[1])


class Cli1310(unittest.TestCase):
    def test_cli_flags_unclosed_finished(self):
        rc, out = run_cli({'finished': ['b1', 'b2'], 'closed': ['b1']})
        self.assertEqual(rc, 1)
        self.assertEqual(out["unclosed_finished"], ['b2'])
        self.assertNotIn("unclosed_finished", run_cli({})[1])


class Cli1314(unittest.TestCase):
    def test_cli_flags_status_unchecked(self):
        rc, out = run_cli({'ci_checked': True, 'mvp_checked': False})
        self.assertEqual(rc, 1)
        self.assertEqual(out["status_unchecked"], ['MVP'])
        self.assertNotIn("status_unchecked", run_cli({})[1])


class Cli1316(unittest.TestCase):
    def test_cli_flags_closable(self):
        rc, out = run_cli({'builders': [{'id': 'a', 'state': 'DONE'}, {'id': 'b', 'state': 'RUNNING'}]})
        self.assertEqual(rc, 1)
        self.assertEqual(out["closable"], ['a'])
        self.assertNotIn("closable", run_cli({})[1])
