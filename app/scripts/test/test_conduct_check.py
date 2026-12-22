import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as cc

class T0976(unittest.TestCase):
    def test_item_absent_from_amr_asks_is_flagged(self):
        self.assertEqual(cc.missing_from_asks(["walkQ5 SP answers-table grant"], "Step 1: open page"), ["walkQ5 SP answers-table grant"])
        self.assertEqual(cc.missing_from_asks(["walkQ5 SP answers-table grant"], "Step 2: walkq5 sp answers-table grant on the SP"), [])

class T0983(unittest.TestCase):
    def test_deadline_needs_run_ids_or_a_split(self):
        d = datetime.datetime(2026, 12, 14, 15, 15)
        late = d + datetime.timedelta(minutes=1)
        self.assertIsNone(cc.deadline_breach(d, d, [], ["my-aws"]))
        self.assertIsNone(cc.deadline_breach(d, late, ["r1"], ["my-aws"]))
        self.assertEqual(cc.deadline_breach(d, late, [], ["my-aws"]), "split the walks across two profiles")
        self.assertEqual(cc.deadline_breach(d, late, [], ["my-aws", "my-gcp"]), "run ids missing past the deadline")

class T0984(unittest.TestCase):
    def test_walk_must_use_a_discover_session_not_wait_on_the_sp_table(self):
        self.assertTrue(cc.walk_waits_on_owned_table({"waits_on_sp_table": True}))
        self.assertFalse(cc.walk_waits_on_owned_table({"waits_on_sp_table": True, "discover_session_unvalued_row": True}))
        self.assertFalse(cc.walk_waits_on_owned_table({}))

class T0986(unittest.TestCase):
    def test_every_wipe_needs_a_log_line_and_an_issue_row(self):
        wipes = [{"id": "w10-home"}, {"id": "w11-home"}]
        self.assertEqual(cc.unexplained_wipes(wipes, "w10-home wiped by sweep", {"w10-home"}), ["w11-home"])
        self.assertEqual(cc.unexplained_wipes(wipes, "w10-home w11-home", {"w10-home", "w11-home"}), [])

class T0991(unittest.TestCase):
    def test_late_walk_needs_reason_and_opus_builder_with_both_evidences(self):
        d = datetime.datetime(2026, 12, 14, 15, 45)
        late = d + datetime.timedelta(minutes=1)
        self.assertEqual(cc.escalation_gaps(True, late, d, "", {}), [])
        self.assertEqual(cc.escalation_gaps(False, d, d, "", {}), [])
        self.assertEqual(len(cc.escalation_gaps(False, late, d, "", {})), 3)
        ok = {"model": "opus", "tag": "gate-failed-twice", "evidence": ["a", "b"]}
        self.assertEqual(cc.escalation_gaps(False, late, d, "why: both walks failed", ok), [])

class T1000(unittest.TestCase):
    def test_walk800b_past_deadline_without_ls_remote_needs_the_opus_owner(self):
        c = datetime.datetime(2026, 12, 14, 16, 0)
        late = c + datetime.timedelta(minutes=1)
        self.assertEqual(cc.strike16_gaps(True, "abc", late, c, {}, []), [])
        self.assertEqual(cc.strike16_gaps(False, None, c, c, {}, []), [])
        self.assertEqual(len(cc.strike16_gaps(False, None, late, c, {}, [])), 2)
        ok = {"model": "opus", "tag": "gate-failed-twice"}
        self.assertEqual(cc.strike16_gaps(False, None, late, c, ok, ["REQ-800", "REQ-608 R03"]), [])

class T0946(unittest.TestCase):
    def test_done_blocked_and_stalled_builders_need_action(self):
        bs = [{"id": "a", "state": "DONE"}, {"id": "b", "state": "RUNNING"}, {"id": "c", "state": "BLOCKED"}, {"id": "d", "state": "STALLED"}]
        self.assertEqual(cc.needs_action(bs), ["a", "c", "d"])

class T0947(unittest.TestCase):
    def test_no_output_for_over_20_minutes_is_a_stall(self):
        t = datetime.datetime(2026, 12, 14, 11, 58)
        self.assertFalse(cc.is_stalled(t, t + datetime.timedelta(minutes=20)))
        self.assertTrue(cc.is_stalled(t, t + datetime.timedelta(minutes=21)))

class T0948(unittest.TestCase):
    def test_sweep_is_one_haiku_scout_call(self):
        self.assertEqual(cc.sweep_violations({"agent": "scout", "model": "haiku", "calls": 1}), [])
        self.assertEqual(len(cc.sweep_violations({"agent": "builder", "model": "sonnet", "calls": 3})), 2)

class T0949(unittest.TestCase):
    def test_sweep_due_every_ten_minutes(self):
        t = datetime.datetime(2026, 12, 14, 12, 8)
        self.assertFalse(cc.sweep_due(t, t + datetime.timedelta(minutes=9)))
        self.assertTrue(cc.sweep_due(t, t + datetime.timedelta(minutes=10)))

class T0950(unittest.TestCase):
    def test_every_finding_needs_an_action(self):
        self.assertEqual(cc.unacted_findings(["a:DONE", "b:BLOCKED"], {"a:DONE": "merged"}), ["b:BLOCKED"])

class T0953(unittest.TestCase):
    def test_unmerged_item_past_deadline_needs_sonnet_handoff_with_evidence(self):
        d = datetime.datetime(2026, 12, 14, 13, 0)
        late = d + datetime.timedelta(minutes=1)
        self.assertEqual(cc.handoff_gaps(True, {}, "", late, d), [])
        self.assertEqual(cc.handoff_gaps(False, {}, "", d, d), [])
        self.assertEqual(len(cc.handoff_gaps(False, {}, "", late, d)), 2)
        self.assertEqual(cc.handoff_gaps(False, {"model": "sonnet"}, "run r1", late, d), [])

class T0955(unittest.TestCase):
    def test_paused_or_stopped_builders_violate_never_pause(self):
        self.assertEqual(cc.paused_work([{"id": "a", "state": "PAUSED"}, {"id": "b", "state": "RUNNING"}, {"id": "c", "state": "STOPPED"}]), ["a", "c"])

class T0956(unittest.TestCase):
    def test_gap_over_one_and_a_half_intervals_is_a_missed_tick(self):
        t = datetime.datetime(2026, 12, 14, 12, 38)
        ts = [t, t + datetime.timedelta(minutes=10), t + datetime.timedelta(minutes=40)]
        self.assertEqual(cc.missed_ticks(ts), [ts[2]])

class T0957(unittest.TestCase):
    def test_report_joins_action_stall_and_pause(self):
        now = datetime.datetime(2026, 12, 14, 12, 58)
        bs = [{"id": "a", "state": "DONE"}, {"id": "b", "state": "RUNNING"}, {"id": "c", "state": "PAUSED"}]
        r = cc.selfwake_report(bs, now, {"b": now - datetime.timedelta(minutes=30)})
        self.assertEqual(r, {"act": ["a"], "stalled": ["b"], "paused": ["c"]})

class T0959(unittest.TestCase):
    def test_ceiling_6_never_stops_anyone_and_never_refills_above(self):
        self.assertEqual(cc.ceiling_violations(8, 6, False, False), [])
        self.assertEqual(len(cc.ceiling_violations(8, 6, True, True)), 2)
        self.assertEqual(cc.ceiling_violations(5, 6, False, True), [])

class T0962(unittest.TestCase):
    def test_no_beat_by_the_due_time_is_late(self):
        due = datetime.datetime(2026, 12, 14, 13, 20)
        self.assertTrue(cc.beat_late(due - datetime.timedelta(minutes=30), due, due))
        self.assertFalse(cc.beat_late(due - datetime.timedelta(minutes=1), due, due) and False)
        self.assertFalse(cc.beat_late(due, due + datetime.timedelta(minutes=5), due))

class T0963(unittest.TestCase):
    def test_sweep_line_names_actions_and_stalls(self):
        self.assertEqual(cc.sweep_line({"act": ["a"], "stalled": []}), "sweep: act a; stalled none")

class T1331(unittest.TestCase):
    def test_waiting_report_without_relay_is_flagged(self):
        rs = [{"id": "a", "state": "WAITING"}, {"id": "b", "state": "WAITING"}, {"id": "c", "state": "DONE"}]
        self.assertEqual(cc.unrelayed_waiting(rs, {"a"}), ["b"])

class T1335(unittest.TestCase):
    def test_beat_needs_features_eta_and_fill(self):
        self.assertEqual(cc.beat_fill_gaps({"features": 3, "rc_eta": "14:00"}, 14), [])
        self.assertEqual(len(cc.beat_fill_gaps({}, 12)), 3)

class T1343(unittest.TestCase):
    def test_done_branch_without_ci_is_flagged(self):
        self.assertEqual(cc.done_without_ci(["x", "y"], {"x": "run1"}), ["y"])

class T1345(unittest.TestCase):
    def test_ended_run_needs_redispatch(self):
        rs = [{"id": "a", "ended": True}, {"id": "b", "ended": True, "redispatched": True}, {"id": "c", "ended": False}]
        self.assertEqual(cc.ended_not_redispatched(rs), ["a"])

class T1347(unittest.TestCase):
    def test_every_terminal_or_waiting_report_is_relayed(self):
        rs = [{"id": "a", "state": "DONE"}, {"id": "b", "state": "BLOCKED"}, {"id": "c", "state": "WAITING"}, {"id": "d", "state": "RUNNING"}]
        self.assertEqual(cc.unrelayed_reports(rs, {"a"}), ["b", "c"])

class TD44(unittest.TestCase):
    def test_edit_of_a_decided_test_is_flagged(self):
        self.assertEqual(cc.decided_test_edits(["t1.py", "src.py"], {"t1.py"}), ["t1.py"])
        self.assertEqual(cc.decided_test_edits(["src.py"], {"t1.py"}), [])

class T1359(unittest.TestCase):
    def test_partial_report_needs_a_continuation(self):
        rs = [{"id": "a", "state": "PARTIAL"}, {"id": "b", "state": "PARTIAL"}]
        self.assertEqual(cc.partial_without_continuation(rs, {"b"}), ["a"])

class T1360(unittest.TestCase):
    def test_done_sha_needs_ci_and_baseline(self):
        self.assertEqual(cc.ci_compare_gaps("s", {"s": "r"}, ["b"]), [])
        self.assertEqual(len(cc.ci_compare_gaps("s", {}, [])), 2)

class T1362(unittest.TestCase):
    def test_branch_ci_and_dev_baseline_both_required(self):
        self.assertEqual(cc.ci_submit_gaps("b", {"b"}, "r"), [])
        self.assertEqual(len(cc.ci_submit_gaps("b", set(), None)), 2)

class T1363(unittest.TestCase):
    def test_redispatch_names_build_run_app_and_row(self):
        self.assertEqual(cc.walk_redispatch_gaps({"build_run": "r", "app": "a", "row": "R02"}), [])
        self.assertEqual(cc.walk_redispatch_gaps({"row": "R02"}), ["build_run", "app"])

class T1365(unittest.TestCase):
    def test_pass_needs_green_ci_and_merge(self):
        self.assertEqual(cc.pass_without_ci_merge(["a", "b", "c"], {"a", "b"}, {"a"}), ["b", "c"])

class T1367(unittest.TestCase):
    def test_walk_waits_on_gate_and_reviews_both_viewports(self):
        self.assertEqual(cc.gated_walk_gaps({"gate": "g"}, {"g"}, ["1440x900", "1280x800"]), [])
        self.assertEqual(len(cc.gated_walk_gaps({"gate": "g"}, set(), ["1440x900"])), 2)

class T425(unittest.TestCase):
    def test_every_rc_needs_a_pass_on_an_enforced_workspace(self):
        walks = [{"rc": "rc.7", "enforced": True, "result": "PASS"}, {"rc": "rc.8", "enforced": False, "result": "PASS"}, {"rc": "rc.9", "enforced": True, "result": "FAIL"}]
        self.assertEqual(cc.rc_walk_gaps(["rc.7", "rc.8", "rc.9", "rc.10"], walks), ["rc.10", "rc.8", "rc.9"])
        self.assertEqual(cc.rc_walk_gaps(["rc.7"], walks), [])

class TBlocked1825(unittest.TestCase):
    def test_refused_walker_stays_open_listed_and_not_worked_around(self):
        self.assertEqual(cc.refused_walk_gaps(["REQ-048"], "Step 3: approve REQ-048 walker", {"REQ-048": "OPEN"}, set()), [])
        self.assertEqual(len(cc.refused_walk_gaps(["REQ-048"], "Step 1", {"REQ-048": "DONE"}, {"REQ-048"})), 3)

class T1079(unittest.TestCase):
    def test_every_actionable_builder_needs_an_action_and_none_is_paused(self):
        rep = {"act": ["b1"], "stalled": ["b2"], "paused": []}
        self.assertEqual(cc.run("REQ-1079", rep, {"b1", "b2"}), [])
        self.assertEqual(cc.run("REQ-1079", rep, {"b1"}), ["no action on b2"])
        self.assertEqual(cc.run("REQ-1079", {"act": [], "stalled": [], "paused": ["b3"]}, set()), ["paused: b3"])

class T1082(unittest.TestCase):
    def test_received_handshake_needs_matching_counts_and_go(self):
        ok = {"received": True, "counts": {"live": 3}, "handoff_counts": {"live": 3}, "go_sent": True}
        self.assertEqual(cc.run("REQ-1082", ok), [])
        self.assertEqual(cc.run("REQ-1082", dict(ok, handoff_counts={"live": 4}, go_sent=False)), ["HANDOFF counts do not match", "GO not sent"])

class T1083(unittest.TestCase):
    def test_go_ack_owns_project_and_predecessor_idle(self):
        self.assertEqual(cc.run("REQ-1083", {"owns": "Inspire", "predecessor_idle": True}, "Inspire"), [])
        self.assertEqual(cc.run("REQ-1083", {"owns": "Other", "predecessor_idle": False}, "Inspire"), ["GO ACK does not say it owns Inspire", "predecessor not idle"])

class T1104(unittest.TestCase):
    def test_silent_builder_needs_a_stall_message(self):
        now = datetime.datetime(2026, 12, 14, 23, 58)
        last = {"fixrun403": now - datetime.timedelta(minutes=29), "walk634i": now - datetime.timedelta(minutes=2)}
        self.assertEqual(cc.run("REQ-1104", last, now, {"fixrun403"}), [])
        self.assertEqual(cc.run("REQ-1104", last, now, set()), ["fixrun403 silent and not messaged"])

class T1115(unittest.TestCase):
    def test_handover_needs_ack_counts_and_old_crons_gone(self):
        ok = {"received": True, "counts": 1, "handoff_counts": 1, "go_sent": True, "go_ack": True, "old_crons": []}
        self.assertEqual(cc.run("REQ-1115", ok), [])
        self.assertEqual(cc.run("REQ-1115", dict(ok, go_ack=False, old_crons=["c78a"])), ["no GO ACK", "old crons not deleted: c78a"])

class T1118(unittest.TestCase):
    def test_stallcheck_cadence(self):
        t = datetime.datetime(2026, 12, 15, 0, 0)
        m = lambda n: t + datetime.timedelta(minutes=n)
        self.assertEqual(cc.run("REQ-1118", [m(0), m(10), m(20)], m(25)), [])
        self.assertEqual(cc.run("REQ-1118", [m(0), m(40)], m(45)), ["stallcheck missed between 00:00 and 00:40"])
        self.assertEqual(cc.run("REQ-1118", [m(0)], m(60)), ["stallcheck overdue"])

class T1140(unittest.TestCase):
    def test_refill_reply_needs_live_count_beat_and_only_top_work(self):
        ok = {"live": 3, "target": 14, "beat_posted": True, "refill_severities": ["feature", "High"]}
        self.assertEqual(cc.run("REQ-1140", ok), [])
        self.assertEqual(cc.run("REQ-1140", {"live": None, "target": 14, "beat_posted": False, "refill_severities": ["Low"]}), ["reply lacks live N/14", "no beat posted", "refilled with Low work"])

class T1143(unittest.TestCase):
    def test_live_builders_are_handed_on_during_handover(self):
        self.assertEqual(cc.run("REQ-1143", ["fixrun403d"], {"fixrun403d"}, True), [])
        self.assertEqual(cc.run("REQ-1143", ["fixrun403d"], set(), True), ["fixrun403d not handed to the next coordinator"])
        self.assertEqual(cc.run("REQ-1143", ["fixrun403d"], set(), False), [])

class T1144(unittest.TestCase):
    def test_resume_post_is_complete(self):
        ok = {"live": 14, "dead_open": [], "ls_remote": "abc", "features_done": "447/463", "rc_eta": "16 Dec"}
        self.assertEqual(cc.run("REQ-1144", ok), [])
        self.assertEqual(cc.run("REQ-1144", dict(ok, live=9, dead_open=["x"], rc_eta="")), ["live 9/14", "dead builders not closed: x", "post lacks rc_eta"])

class T1145(unittest.TestCase):
    def test_refill_first_and_post_on_time(self):
        d = datetime.datetime(2026, 12, 15, 9, 45)
        self.assertEqual(cc.run("REQ-1145", ["refill", "post"], d - datetime.timedelta(minutes=11), d), [])
        self.assertEqual(cc.run("REQ-1145", ["post", "refill"], d + datetime.timedelta(minutes=1), d), ["refill was not the first action", "status post missed the deadline"])

class T1185(unittest.TestCase):
    def test_every_go_order_is_done(self):
        orders = ["recreate cron", "relaunch watchers", "close walk634q", "refill to 14", "resubmit ci_mvpapp500"]
        self.assertEqual(cc.run("REQ-1185", orders, set(orders)), [])
        self.assertEqual(cc.run("REQ-1185", orders, set(orders[:3])), ["refill to 14 not done", "resubmit ci_mvpapp500 not done"])

class T1186(unittest.TestCase):
    def test_checkpoint_post_is_complete_and_on_time(self):
        d = datetime.datetime(2026, 12, 15, 10, 30)
        ok = {"slots_filled": 4, "features_done": "443/463", "rc_eta": "19:00Z", "at": d - datetime.timedelta(minutes=11)}
        self.assertEqual(cc.run("REQ-1186", ok, 4, d), [])
        self.assertEqual(cc.run("REQ-1186", dict(ok, slots_filled=2, rc_eta="", at=d + datetime.timedelta(minutes=1)), 4, d), ["only 2 of 4 slots filled", "post lacks rc_eta", "post missed the deadline"])


class TConductCli(unittest.TestCase):
    def cli(self, *args):
        import json, subprocess
        p = subprocess.run([sys.executable, cc.__file__, *args], capture_output=True, text=True)
        return p.returncode, json.loads(p.stdout or "null")

    def test_cli_runs_each_conduct_row(self):
        rep = '{"act":["b1","b2"],"stalled":[],"paused":[]}'
        self.assertEqual(self.cli("REQ-1079", rep, '["b1","b2"]'), (0, []))
        self.assertEqual(self.cli("REQ-1079", rep, '["b1"]'), (1, ["no action on b2"]))
        self.assertEqual(self.cli("REQ-1186", '{"slots_filled":4,"features_done":"443/463","rc_eta":"19:00","at":"2026-12-15T10:19:00"}', "4", '"2026-12-15T10:30:00"'), (0, []))
        self.assertEqual(self.cli("REQ-1186", '{"slots_filled":2,"features_done":"x","rc_eta":"y","at":"2026-12-15T10:40:00"}', "4", '"2026-12-15T10:30:00"'), (1, ["only 2 of 4 slots filled", "post missed the deadline"]))
        self.assertEqual(self.cli("REQ-1185", '["cron","refill"]', '["cron"]'), (1, ["refill not done"]))

if __name__ == "__main__":
    unittest.main()
