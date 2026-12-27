import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coord_conduct_check import violations


class CoordConductCheck(unittest.TestCase):
    def test_req0822_builder_without_run_id_is_flagged(self):
        bad = {"builders": [{"name": "w1", "state": "running"}]}
        good = {"builders": [{"name": "w1", "state": "running", "run_id": "r1"}, {"name": "w2", "state": "closed"}]}
        self.assertTrue(any("REQ-0822" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])

    def test_req0824_unpassed_walk_needs_a_sent_back_builder(self):
        bad = {"walk_results": [{"row": "X", "result": "partial"}]}
        good = {"walk_results": [{"row": "X", "result": "partial", "sent_back_to": "w3"}, {"row": "Y", "result": "pass"}]}
        self.assertTrue(any("REQ-0824" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])

    def test_req0828_failing_walk_needs_a_fix_builder(self):
        bad = {"walk_results": [{"row": "X", "result": "fail", "sent_back_to": "w3"}]}
        good = {"walk_results": [{"row": "X", "result": "fail", "sent_back_to": "w3", "fix_builder": "f1"}]}
        self.assertTrue(any("REQ-0828" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])

    def test_req0829_waiting_builder_names_what_it_waits_on(self):
        bad = {"builders": [{"name": "w", "state": "waiting", "run_id": "r1"}]}
        good = {"builders": [{"name": "w", "state": "waiting", "run_id": "r1", "waiting_on": "r2"}]}
        self.assertTrue(any("REQ-0829" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])

    def test_req0830_freeze_blocks_new_builders_and_needs_family_rate(self):
        bad = {"freeze": True, "builders": [{"name": "n", "state": "closed", "spawned_after_freeze": True}]}
        good = {"freeze": True, "family_per_hour": 4.2, "builders": [{"name": "o", "state": "closed"}]}
        found = violations(bad)
        self.assertEqual(sum("REQ-0830" in v for v in found), 2)
        self.assertEqual(violations(good), [])
        self.assertEqual(violations({"builders": [{"name": "n", "state": "closed", "spawned_after_freeze": True}]}), [])

    def test_req0848_stalled_dev_needs_a_dispatch_list_with_deadlines(self):
        bad = {"dev_new_commits": 0, "deadline_passed": True, "dispatch_list": [{"item": "a"}]}
        good = {"dev_new_commits": 0, "deadline_passed": True, "dispatch_list": [{"item": "a", "deadline": "15:00Z"}]}
        self.assertTrue(any("REQ-0848" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])
        self.assertEqual(violations({"dev_new_commits": 3, "deadline_passed": True}), [])

    def test_req1224_referenced_id_needs_a_ledger_row(self):
        bad = {"referenced_ids": ["REQ-C65-005", "REQ-1"], "ledger_ids": ["REQ-1"]}
        good = {"referenced_ids": ["REQ-1"], "ledger_ids": ["REQ-1", "REQ-2"]}
        self.assertEqual([v.split()[1] for v in violations(bad) if "REQ-1224" in v], ["REQ-C65-005"])
        self.assertEqual(violations(good), [])

    def test_req1226_undeletable_scratch_app_needs_an_amr_asks_step(self):
        bad = {"scratch_apps": [{"name": "a", "state": "up", "delete_denied": True}]}
        good = {"scratch_apps": [{"name": "a", "state": "up", "delete_denied": True, "amr_asks_step": 6}, {"name": "b", "state": "deleted"}]}
        self.assertTrue(any("REQ-1226" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])

    def test_req1242_live_confirm_waits_for_green_ci(self):
        bad = {"fixes": [{"name": "f", "ci": "pending", "live_confirm_started": True}]}
        good = {"fixes": [{"name": "f", "ci": "green", "live_confirm_started": True}, {"name": "g", "ci": "pending"}]}
        self.assertTrue(any("REQ-1242" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])

    def test_req1244_done_walk_names_build_and_dev_status(self):
        bad = {"walk_done": [{"name": "w", "build": "e31ff"}]}
        good = {"walk_done": [{"name": "w", "build": "e31ff", "on_dev": False}]}
        self.assertTrue(any("REQ-1244" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])

    def test_req1245_idle_builders_closed_and_slots_refilled(self):
        bad = {"cap": 3, "backlog": 2, "builders": [{"name": "i", "state": "idle", "run_id": "r"}]}
        good = {"cap": 1, "backlog": 2, "builders": [{"name": "i", "state": "closed"}, {"name": "r", "state": "running", "run_id": "r"}]}
        self.assertEqual(sum("REQ-1245" in v for v in violations(bad)), 2)
        self.assertEqual(violations(good), [])

    def test_req1250_merge_needs_opus_review_and_green_ci(self):
        bad = {"merges": [{"name": "m", "ci": "green"}]}
        good = {"merges": [{"name": "m", "ci": "green", "opus_review": True}]}
        self.assertTrue(any("REQ-1250" in v for v in violations(bad)))
        self.assertEqual(violations(good), [])

    def test_req0980_rollover_needs_go(self):
        self.assertTrue(any("REQ-0980" in v for v in violations({"rollover": {"received": True}})))
        self.assertEqual(violations({"rollover": {"received": True, "go_sent": True, "crons": ["HEARTBEAT", "SELFWAKE"]}}), [])

    def test_req0982_rollover_recreates_both_crons(self):
        bad = {"rollover": {"go_sent": True, "crons": ["HEARTBEAT"]}}
        good = {"rollover": {"go_sent": True, "crons": ["HEARTBEAT", "SELFWAKE"]}}
        self.assertEqual(sum("REQ-0982" in v for v in violations(bad)), 1)
        self.assertEqual(violations(good), [])

    def test_req0985_rolled_over_coordinator_is_closed(self):
        self.assertTrue(any("REQ-0985" in v for v in violations({"coordinators": [{"name": "c", "rolled_over": True, "state": "live"}]})))
        self.assertEqual(violations({"coordinators": [{"name": "c", "rolled_over": True, "state": "closed"}, {"name": "d", "state": "live"}]}), [])

    def test_req0987_sweep_acts_on_done_blocked_stalled(self):
        self.assertTrue(any("REQ-0987" in v for v in violations({"sweep_builders": [{"name": "b", "state": "blocked"}]})))
        self.assertEqual(violations({"sweep_builders": [{"name": "b", "state": "blocked", "acted": True}, {"name": "c", "state": "running"}]}), [])

    def test_req0988_crons_are_never_paused(self):
        self.assertTrue(any("REQ-0988" in v for v in violations({"crons": [{"name": "SELFWAKE", "paused": True}]})))
        self.assertEqual(violations({"crons": [{"name": "SELFWAKE"}]}), [])

    def test_req0989_sweep_runs_on_haiku(self):
        self.assertTrue(any("REQ-0989" in v for v in violations({"sweep": {"model": "sonnet"}})))
        self.assertEqual(violations({"sweep": {"model": "haiku"}}), [])

    def test_req0990_due_walk_post_has_run_id_and_cost(self):
        self.assertTrue(any("REQ-0990" in v for v in violations({"walk_posts": [{"walk": "w", "due": True, "run_id": "r"}]})))
        self.assertEqual(violations({"walk_posts": [{"walk": "w", "due": True, "run_id": "r", "cost": 0}]}), [])

    def test_req0992_live_builders_stay_under_cap(self):
        two = [{"name": "a", "state": "running", "run_id": "r"}, {"name": "b", "state": "running", "run_id": "r"}]
        self.assertTrue(any("REQ-0992" in v for v in violations({"max_builders": 1, "builders": two})))
        self.assertEqual(violations({"max_builders": 2, "builders": two}), [])

    def test_req0993_exactly_one_sweep_per_tick(self):
        self.assertTrue(any("REQ-0993" in v for v in violations({"sweeps_this_tick": 2})))
        self.assertEqual(violations({"sweeps_this_tick": 1}), [])

    def test_req0994_granted_ask_is_marked_done(self):
        self.assertTrue(any("REQ-0994" in v for v in violations({"amr_asks": [{"n": 1, "granted": True}]})))
        self.assertEqual(violations({"amr_asks": [{"n": 1, "granted": True, "marked_done": True}]}), [])

    def test_req0996_done_asks_leave_the_script(self):
        self.assertTrue(any("REQ-0996" in v for v in violations({"amr_asks": [{"n": 2, "marked_done": True, "in_script": True}]})))
        self.assertEqual(violations({"amr_asks": [{"n": 2, "marked_done": True, "in_script": False}]}), [])

    def test_req0997_no_step_parked_for_amr_to_run(self):
        self.assertTrue(any("REQ-0997" in v for v in violations({"briefs": [{"name": "b", "text": "Step 2: Amr must run X"}]})))
        self.assertEqual(violations({"briefs": [{"name": "b", "text": "Step 2: run X"}]}), [])

    FULL = {"name": "r", "branch": "scratch/b", "status": "done", "sha": "a", "ci": "green", "run_id": "x", "build": "b", "relayed_to": "c", "at": "t", "cause": "c", "fix_ci": "green", "fault_fixed": True, "defect_row": "R", "cleanup_listed": True}

    def test_req1302_done_report_carries_a_ci_result(self):
        self.assertTrue(any("REQ-1302" in v for v in violations({"reports": [dict(self.FULL, ci=None)]})))
        self.assertEqual(violations({"reports": [self.FULL]}), [])

    def test_req1305_script_fault_is_marked_fixed(self):
        self.assertTrue(any("REQ-1305" in v for v in violations({"reports": [dict(self.FULL, fault="s", fault_fixed=False)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, fault="s")]}), [])

    def test_req1308_waiting_report_carries_a_run_id(self):
        self.assertTrue(any("REQ-1308" in v for v in violations({"reports": [dict(self.FULL, status="waiting", run_id=None)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="waiting")]}), [])

    def test_req1309_waiting_relay_names_build_and_install_id(self):
        self.assertTrue(any("REQ-1309" in v for v in violations({"reports": [dict(self.FULL, status="waiting", build=None)]})))
        self.assertTrue(any("REQ-1309" in v for v in violations({"reports": [dict(self.FULL, status="waiting", install_pending=True)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="waiting", install_pending=True, install_id="i")]}), [])

    def test_req1311_defect_gets_a_row_and_cleanup_is_listed(self):
        found = violations({"reports": [dict(self.FULL, product_defect=True, defect_row=None, cleanup_owed=True, cleanup_listed=False)]})
        self.assertEqual(sum("REQ-1311" in v for v in found), 2)
        self.assertEqual(violations({"reports": [dict(self.FULL, product_defect=True, cleanup_owed=True)]}), [])

    def test_req1312_finished_builders_get_a_refill(self):
        base = {"reports": [dict(self.FULL)], "free_slots": 1, "backlog": 2}
        self.assertTrue(any("REQ-1312" in v for v in violations(base)))
        self.assertEqual(violations(dict(base, refill_dispatched=True)), [])

    def test_req1313_ordered_close_happens_and_merge_ci_is_reported(self):
        bad = {"coordinators": [{"name": "c", "close_ordered": True, "state": "live"}], "merges": [{"name": "m", "ci": "green", "opus_review": True, "fast_forward": True}]}
        self.assertEqual(sum("REQ-1313" in v for v in violations(bad)), 2)
        good = {"coordinators": [{"name": "c", "close_ordered": True, "state": "closed"}], "merges": [{"name": "m", "ci": "green", "opus_review": True, "fast_forward": True, "ci_reported": True}]}
        self.assertEqual(violations(good), [])

    def test_req1323_handoff_creates_successor_archives_and_forwards(self):
        found = violations({"handoff": {"required": True, "successor": "c87"}})
        self.assertEqual(sum("REQ-1323" in v for v in found), 2)
        self.assertEqual(violations({"handoff": {"required": True, "successor": "c87", "children_archived": True, "relays_forwarded": True}}), [])

    def test_req1327_blocked_relay_names_cause_and_recipient(self):
        self.assertTrue(any("REQ-1327" in v for v in violations({"reports": [dict(self.FULL, status="blocked", cause=None)]})))
        self.assertTrue(any("REQ-1327" in v for v in violations({"reports": [dict(self.FULL, status="blocked", relayed_to=None)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="blocked")]}), [])

    def test_req1328_waiting_relay_reaches_a_coordinator(self):
        self.assertTrue(any("REQ-1328" in v for v in violations({"reports": [dict(self.FULL, status="waiting", relayed_to=None)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="waiting")]}), [])

    def test_req1329_waiting_relay_is_timestamped(self):
        self.assertTrue(any("REQ-1329" in v for v in violations({"reports": [dict(self.FULL, status="waiting", at=None)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="waiting")]}), [])

    def test_req1330_fix_commit_carries_a_ci_result(self):
        self.assertTrue(any("REQ-1330" in v for v in violations({"reports": [dict(self.FULL, status="waiting", fix_sha="1e4", fix_ci=None)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="waiting", fix_sha="1e4")]}), [])

    def test_req0856_builders_ordered_up_are_live(self):
        self.assertTrue(any("REQ-0856" in v for v in violations({"builders_target": 6, "builders_live": 4, "backlog": 3})))
        self.assertEqual(violations({"builders_target": 6, "builders_live": 6, "backlog": 3}), [])

    def test_req0928_done_report_fix_is_on_dev(self):
        self.assertTrue(any("REQ-0928" in v for v in violations({"reports": [dict(self.FULL, status="done", ci="green", fix_sha="1aa", fix_ci="green", fix_on_dev=False)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="done", ci="green", fix_sha="1aa", fix_ci="green", fix_on_dev=True)]}), [])

    def test_req0951_missed_deadline_launches_a_parallel_walk(self):
        late = {"run_id": "r1", "deadline_passed": True, "run_passed": False}
        self.assertTrue(any("REQ-0951" in v for v in violations({"walks": [late]})))
        self.assertEqual(violations({"walks": [dict(late, parallel_launched=True)]}), [])
        self.assertEqual(violations({"walks": [dict(late, run_passed=True)]}), [])

    def test_req1017_merge_by_deadline_gives_ls_remote(self):
        only = lambda merges: [v for v in violations({"merges": merges}) if "REQ-1017" in v]
        self.assertTrue(only([{"name": "m", "deadline_passed": True}]))
        self.assertTrue(only([{"name": "m", "merged": True}]))
        self.assertEqual(only([{"name": "m", "merged": True, "ls_remote": "abc"}]), [])
        self.assertEqual(only([{"name": "m", "deadline_passed": True, "red_quoted": True}]), [])

    def test_req1322_waiting_relay_names_run_branch_and_sha(self):
        only = lambda r: [v for v in violations({"reports": [r]}) if "REQ-1322" in v]
        w = dict(self.FULL, status="waiting")
        self.assertTrue(only(dict(w, run_id=None)))
        self.assertTrue(only(dict(w, branch=None)))
        self.assertTrue(only(dict(w, sha=None)))
        self.assertEqual(only(w), [])
        self.assertEqual(only(dict(self.FULL, status="done")), [])


class Governor1264To1288(unittest.TestCase):
    def only(self, tag, state):
        return [v for v in violations(state) if tag in v]

    def test_req1264_beat_names_a_merge_or_blocking_ci(self):
        self.assertTrue(self.only("REQ-1264", {"beat": {"posted": False, "merged": ["a"]}}))
        self.assertTrue(self.only("REQ-1264", {"beat": {"posted": True}}))
        self.assertEqual(self.only("REQ-1264", {"beat": {"posted": True, "blocking_ci": "run-9"}}), [])

    def test_req1265_waiting_builder_has_a_followup(self):
        got = self.only("REQ-1265", {"builders": [{"name": "w1", "state": "waiting", "run_id": "r", "waiting_on": "r", "followups": []}, {"name": "w2", "state": "waiting", "run_id": "r", "waiting_on": "r", "followups": ["x"]}]})
        self.assertEqual(len(got), 1)
        self.assertIn("w1", got[0])

    def test_req1270_rollover_needs_received(self):
        got = self.only("REQ-1270", {"rollovers": [{"to": "C85", "received": False}, {"to": "C84", "received": True}]})
        self.assertEqual(got, ["REQ-1270 rollover to C85 has no RECEIVED reply"])

    def test_req1274_refill_and_relay_to_successor(self):
        self.assertTrue(self.only("REQ-1274", {"live_builders": 13, "briefs_held_on_runs": 6}))
        self.assertEqual(self.only("REQ-1274", {"live_builders": 14, "briefs_held_on_runs": 6}), [])
        s = {"successor": "C85", "waiting_reports": [{"id": "f1", "relayed_to": "C84"}, {"id": "f2", "relayed_to": "C85"}]}
        got = self.only("REQ-1274", s)
        self.assertEqual(len(got), 1)
        self.assertIn("f1", got[0])

    def test_req1282_ff_dev_beat_gap_and_non_admin_403(self):
        got = self.only("REQ-1282", {
            "merge4green": [{"branch": "a", "ff_dev": True, "full_ci": False}, {"branch": "b", "ff_dev": True, "full_ci": True}],
            "beat_times": ["2026-12-15T10:00:00", "2026-12-15T10:20:00", "2026-12-15T11:00:00"],
            "non_admin_403s": [{"path": "/x", "logged": False}, {"path": "/y", "logged": True}]})
        self.assertEqual(len(got), 3)
        self.assertEqual(self.only("REQ-1282", {"beat_times": ["2026-12-15T10:00:00", "2026-12-15T10:30:00"]}), [])

    def test_req1288_takeover_resolves_idle_builders_and_answers_eta(self):
        got = self.only("REQ-1288", {"takeover": {"idle_builders": ["b1", "b2"], "resolved_builders": ["b1"], "eta_sent": True, "eta_reply": None}})
        self.assertEqual(len(got), 2)
        self.assertEqual(self.only("REQ-1288", {"takeover": {"idle_builders": ["b1"], "resolved_builders": ["b1"], "eta_sent": True, "eta_reply": "AGREE"}}), [])
