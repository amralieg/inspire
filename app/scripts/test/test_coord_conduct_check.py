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

    def test_req0845_green_lane_must_be_merged(self):
        bad = {"lanes": [{"name": "datastep", "ci_new": 0}]}
        good = {"lanes": [{"name": "datastep", "ci_new": 0, "merged_sha": "abc1234"}, {"name": "late", "ci_new": 3}]}
        self.assertTrue(any("REQ-0845" in v for v in violations(bad)))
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
        ok = {"ready": [1, 2, 3], "refill_cron_min": 5}
        bad = dict(ok, cap=3, backlog=2, builders=[{"name": "i", "state": "idle", "run_id": "r"}])
        good = dict(ok, cap=1, backlog=2, builders=[{"name": "i", "state": "closed"}, {"name": "r", "state": "running", "run_id": "r"}])
        self.assertEqual(sum("REQ-1245" in v for v in violations(bad)), 2)
        self.assertEqual(violations(good), [])

    def test_req1245_finished_states_are_flagged_until_closed(self):
        ok = {"cap": 4, "backlog": 0, "ready": [1] * 4, "refill_cron_min": 5}
        live = [{"name": f"r{i}", "state": "running", "run_id": "r"} for i in range(4)]
        self.assertEqual(violations(dict(ok, builders=live)), [])
        for st in ("DONE", "BLOCKED", "FAILED", "SUPERSEDED"):
            found = violations(dict(ok, builders=live + [{"name": "x", "state": st}]))
            self.assertEqual(sum("REQ-1235" in v and "builder x" in v for v in found), 1, st)
            self.assertEqual(violations(dict(ok, builders=live + [{"name": "x", "state": "closed"}])), [])

    def test_req1245_cap_comes_from_the_state_and_counts_only_active_builders(self):
        ok = {"cap": 2, "backlog": 1, "ready": [1, 2], "refill_cron_min": 5}
        one = [{"name": "a", "state": "running", "run_id": "r"}]
        self.assertTrue(any("1 of 2 builder slots" in v for v in violations(dict(ok, builders=one))))
        self.assertEqual(violations(dict(ok, builders=one * 2)), [])

    def test_req1235_stalled_builder_is_flagged_until_closed_and_14_slots_are_refilled(self):
        ok = {"cap": 14, "backlog": 3, "ready": [1] * 14, "refill_cron_min": 5}
        live = [{"name": f"r{i}", "state": "running", "run_id": "r"} for i in range(14)]
        self.assertEqual(violations(dict(ok, builders=live)), [])
        found = violations(dict(ok, builders=live + [{"name": "s", "state": "stalled"}]))
        self.assertEqual(sum("REQ-1235" in v and "builder s" in v for v in found), 1)
        self.assertEqual(violations(dict(ok, builders=live[:13] + [{"name": "s", "state": "closed"}])).__len__(), 1)
        self.assertTrue(any("13 of 14 builder slots" in v for v in violations(dict(ok, builders=live[:13]))))
        self.assertTrue(any("REQ-1235" in v and "13 of 14 ready briefs" in v for v in violations(dict(ok, ready=[1] * 13, builders=live))))

    def test_req1238_ready_briefs_match_the_cap(self):
        ok = {"cap": 3, "backlog": 0, "ready": [1, 2, 3], "refill_cron_min": 5, "builders": []}
        self.assertEqual(violations(ok), [])
        self.assertTrue(any("REQ-1238" in v and "2 of 3 ready briefs" in v for v in violations(dict(ok, ready=[1, 2]))))

    def test_req1236_refill_cron_runs_every_5_min(self):
        ok = {"cap": 1, "backlog": 0, "ready": [1], "refill_cron_min": 5, "builders": []}
        self.assertEqual(violations(ok), [])
        self.assertTrue(any("REQ-1236" in v and "every 15 min" in v for v in violations(dict(ok, refill_cron_min=15))))

    def test_req1245_state_missing_fields_fails_the_check(self):
        full = {"cap": 1, "backlog": 0, "ready": [1], "refill_cron_min": 5, "builders": []}
        for k in ("cap", "backlog", "ready", "refill_cron_min"):
            found = violations({x: v for x, v in full.items() if x != k})
            self.assertTrue(any("omits" in v and k in v for v in found), k)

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

    FULL = {"name": "r", "branch": "scratch/b", "status": "done", "sha": "a", "ci": "green", "run_id": "x", "build": "b", "relayed_to": "c", "at": "t", "cause": "c", "fix_ci": "green", "fault_fixed": True, "remaining": ["walk"], "defect_row": "R", "cleanup_listed": True}

    def test_req1302_done_report_carries_a_ci_result(self):
        self.assertTrue(any("REQ-1302" in v for v in violations({"reports": [dict(self.FULL, ci=None)]})))
        self.assertEqual(violations({"reports": [self.FULL]}), [])

    def test_req1305_script_fault_is_marked_fixed(self):
        self.assertTrue(any("REQ-1305" in v for v in violations({"reports": [dict(self.FULL, fault="s", fault_fixed=False)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, fault="s")]}), [])

    def test_req1290_waiting_report_lists_remaining_steps(self):
        self.assertTrue(any("REQ-1290" in v for v in violations({"reports": [dict(self.FULL, status="waiting", remaining=[])]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="waiting")]}), [])

    def test_req1292_green_branch_is_landed(self):
        self.assertTrue(any("REQ-1292" in v for v in violations({"branches": [{"name": "m6", "ci": "green"}]})))
        self.assertEqual(violations({"branches": [{"name": "m6", "ci": "green", "landed": True}, {"name": "n", "ci": "running"}]}), [])

    def test_req1295_denied_step_is_in_the_asks_script(self):
        self.assertTrue(any("REQ-1295" in v for v in violations({"denied_steps": [{"step": "rm-g3"}]})))
        self.assertEqual(violations({"denied_steps": [{"step": "rm-g2", "in_asks_script": True}]}), [])

    def test_req1298_ended_run_dispatches_its_next_phase(self):
        self.assertTrue(any("REQ-1298" in v for v in violations({"runs": [{"id": "v03", "ended": True}]})))
        self.assertEqual(violations({"runs": [{"id": "v02", "ended": True, "next_phase_dispatched": True}, {"id": "v04"}]}), [])

    def test_req1298_plain_run_ids_are_accepted_and_malformed_entries_are_named(self):
        self.assertEqual(violations({"runs": ["v02", "v04"]}), [])
        got = violations({"runs": ["v02", None, 7, ["x"]]})
        self.assertEqual(len([v for v in got if "REQ-1298" in v and "neither a run id" in v]), 3)

    def test_state_gates_run_the_new_checks(self):
        import conduct_check
        got = conduct_check.state_gates({"branches": [{"name": "m6", "ci": "green"}]}, 0)["coord_conduct_check"]
        self.assertTrue(any("REQ-1292" in v for v in got))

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

    def test_req1600_handoff_leaves_no_finished_builder_open(self):
        done = {"required": True, "successor": "c152", "children_archived": True, "relays_forwarded": True}
        found = violations({"handoff": {**done, "finished_left_open": ["h210", "rev4"]}})
        self.assertEqual(len([v for v in found if "REQ-1600" in v]), 2)
        self.assertEqual(violations({"handoff": {**done, "finished_left_open": []}}), [])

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

    def test_req1334_partial_relay_queues_its_remainder(self):
        self.assertTrue(any("REQ-1334" in v for v in violations({"reports": [dict(self.FULL, status="partial")]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="partial", remainder_queued=True)]}), [])

    def test_req1330_fix_commit_carries_a_ci_result(self):
        self.assertTrue(any("REQ-1330" in v for v in violations({"reports": [dict(self.FULL, status="waiting", fix_sha="1e4", fix_ci=None)]})))
        self.assertEqual(violations({"reports": [dict(self.FULL, status="waiting", fix_sha="1e4")]}), [])

    def test_req0856_builders_ordered_up_are_live(self):
        self.assertTrue(any("REQ-0856" in v for v in violations({"builders_target": 6, "builders_live": 4, "backlog": 3})))
        self.assertEqual(violations({"builders_target": 6, "builders_live": 6, "backlog": 3}), [])

    def test_req1252_beat_refills_to_fourteen_builders_through_the_0856_rule(self):
        self.assertTrue(any("REQ-1252" in v for v in violations({"beat_done": True, "builders_live": 12, "backlog": 3})))
        self.assertEqual(violations({"beat_done": True, "builders_live": 14, "backlog": 3}), [])

    def test_req1258_green_branch_is_merged_at_the_beat(self):
        bad = {"beat_done": True, "branches": [{"name": "fix/a", "ci_clean": True}]}
        self.assertTrue(any("REQ-1258" in v for v in violations(bad)))
        self.assertEqual(violations({"beat_done": True, "branches": [{"name": "fix/a", "ci_clean": True, "merged": True}]}), [])

    def test_req1259_beat_holds_fourteen_ready_briefs(self):
        self.assertTrue(any("REQ-1259" in v for v in violations({"beat_done": True, "ready_briefs": 9})))
        self.assertEqual(violations({"beat_done": True, "ready_briefs": 14}), [])

    def test_req1261_exhausted_briefs_with_open_rows_send_a_scout(self):
        bad = {"ready_briefs": 0, "open_feature_rows": 3}
        self.assertTrue(any("REQ-1261" in v for v in violations(bad)))
        self.assertEqual(violations(dict(bad, scout_dispatched=True)), [])


    def test_req0931_milestone_deadline_is_computed_from_time_not_a_flag(self):
        late = {"milestones": [{"name": "M4", "deadline_at": 100, "deadline_passed": False}]}
        self.assertTrue(any("REQ-0931" in v for v in violations(late, now=200)))
        self.assertEqual(violations(late, now=50), [])
        self.assertEqual(violations({"milestones": [{"name": "M4", "deadline_at": 100, "done": True}]}, now=200), [])
        self.assertEqual(violations({"milestones": [{"name": "M4", "deadline_passed": True}]}, now=200), [])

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

    def test_req1014_burn_cap_refill_choice_and_ceiling(self):
        only = lambda s: [v for v in violations(s) if "REQ-1014" in v]
        self.assertTrue(only({"burn_cap": 16, "burn_per_hour": 16.5}))
        self.assertEqual(only({"burn_cap": 16, "burn_per_hour": 15}), [])
        cands = [{"name": "a", "minutes_to_done": 30}, {"name": "b", "minutes_to_done": 5}]
        self.assertTrue(only({"refill": {"picked": "a", "candidates": cands}}))
        self.assertEqual(only({"refill": {"picked": "b", "candidates": cands}}), [])
        self.assertTrue(only({"max_builders": 6, "refill": {"live_before": 6}}))
        self.assertEqual(only({"max_builders": 6, "refill": {"live_before": 5}}), [])

    def test_req1019_required_row_must_be_done_in_the_ledger(self):
        only = lambda s: [v for v in violations(s) if "REQ-1019" in v]
        self.assertEqual(len(only({"required_done_rows": ["REQ-812", "REQ-813"], "ledger_states": {"REQ-812": "OPEN"}})), 2)
        self.assertEqual(only({"required_done_rows": ["REQ-812"], "ledger_states": {"REQ-812": "DONE"}}), [])

    def test_req1045_feature_done_by_the_deadline(self):
        only = lambda d: [v for v in violations({"feature_done_deadline": d}) if "REQ-1045" in v]
        self.assertTrue(only({"passed": True, "done": 0, "required": 1}))
        self.assertEqual(only({"passed": True, "done": 1, "required": 1}), [])
        self.assertEqual(only({"passed": False, "done": 0, "required": 1}), [])

    def test_req0834_no_live_builder_on_a_paused_project(self):
        only = lambda s: [v for v in violations(s) if "REQ-0834" in v]
        paused = ["semunity"]
        self.assertEqual(len(only({"paused_projects": paused, "builders": [{"name": "w", "state": "running", "run_id": "r", "project": "semunity"}]})), 1)
        self.assertEqual(only({"paused_projects": paused, "builders": [{"name": "w", "state": "closed", "project": "semunity"}]}), [])
        self.assertEqual(only({"paused_projects": paused, "builders": [{"name": "w", "state": "running", "run_id": "r", "project": "inspire"}]}), [])

    def test_req1047_beat_sent_and_no_builder_paused_or_stopped(self):
        only = lambda s: [v for v in violations(s) if "REQ-1047" in v]
        self.assertTrue(only({"beat": {"due_passed": True, "sent": False}}))
        self.assertEqual(only({"beat": {"due_passed": True, "sent": True}}), [])
        self.assertTrue(only({"builders": [{"name": "w", "state": "paused", "run_id": "r"}]}))
        self.assertTrue(only({"builders": [{"name": "w", "state": "stopped"}]}))

    def test_req1053_clean_merge_with_remote_sha_by_the_deadline(self):
        only = lambda m: [v for v in violations({"merge_deadline": m}) if "REQ-1053" in v]
        sha = "a" * 40
        self.assertTrue(only({"passed": True, "clean_merges": []}))
        self.assertTrue(only({"passed": True, "clean_merges": [{"sha": "abc", "ls_remote": True}]}))
        self.assertTrue(only({"passed": True, "clean_merges": [{"sha": sha}]}))
        self.assertEqual(only({"passed": True, "clean_merges": [{"sha": sha, "ls_remote": True}]}), [])
        self.assertEqual(only({"passed": False}), [])

    def test_req1192_hourly_dev_merge_and_feature_target(self):
        only = lambda st: [v for v in violations(st) if "REQ-1192" in v]
        self.assertTrue(only({"last_dev_merge_age_s": 3601}))
        self.assertEqual(only({"last_dev_merge_age_s": 3600}), [])
        self.assertTrue(only({"features_done": 400, "features_target": 447}))
        self.assertEqual(only({"features_done": 447, "features_target": 447}), [])

    def test_req1191_builder_brief_without_cleanup_rule_blocks(self):
        import builder_sweep
        bad = {"builders": [{"name": "b2", "id": "b2", "brief": "goal only"}]}
        self.assertTrue(any("REQ-1191" in v and "b2" in v for v in violations(bad)))
        self.assertEqual(violations({"builders": [{"name": "b1", "id": "b1", "brief": "goal. " + builder_sweep.CLEANUP_RULE}]}), [])


class Governor1264To1288(unittest.TestCase):
    def only(self, tag, state):
        return [v for v in violations(state) if tag in v]

    def test_req1264_a_sent_beat_names_a_merge_or_blocking_ci(self):
        self.assertTrue(self.only("REQ-1264", {"beat": {"sent": True}}))
        self.assertEqual(self.only("REQ-1264", {"beat": {"sent": True, "blocking_ci": "run-9"}}), [])
        self.assertEqual(self.only("REQ-1264", {"beat": {"sent": True, "merged": ["a"]}}), [])

    def test_req1265_waiting_builder_has_a_followup(self):
        w = {"state": "waiting", "run_id": "r", "waiting_on": "r"}
        got = self.only("REQ-1265", {"builders": [dict(w, name="w1", followups=[]), dict(w, name="w2", followups=["x"])]})
        self.assertEqual(len(got), 1)
        self.assertIn("w1", got[0])

    def test_req1270_rollover_needs_received(self):
        self.assertEqual(self.only("REQ-1270", {"rollover": {"to": "C85", "received": False}}), ["REQ-1270 rollover to C85 has no RECEIVED reply"])
        self.assertEqual(self.only("REQ-1270", {"rollover": {"to": "C85", "received": True, "go_sent": True, "crons": ["HEARTBEAT", "SELFWAKE"]}}), [])

    def test_req1274_held_briefs_while_short_and_relay_to_successor(self):
        self.assertTrue(self.only("REQ-1274", {"builders_live": 13, "builders_target": 14, "briefs_held_on_runs": 6}))
        self.assertEqual(self.only("REQ-1274", {"builders_live": 14, "builders_target": 14, "briefs_held_on_runs": 6}), [])
        rep = {"status": "waiting", "run_id": "r", "build": "b", "branch": "x", "sha": "s", "at": "t"}
        got = self.only("REQ-1274", {"successor": "C85", "reports": [dict(rep, name="f1", relayed_to="C84"), dict(rep, name="f2", relayed_to="C85")]})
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
    def test_req0911_poll_is_background_bounded_and_exits_on_empty(self):
        good = {"name": "cmp", "background": True, "max_polls": 60, "exits_on_empty": True}
        self.assertEqual(violations({"polls": [good]}), [])
        for bad in (dict(good, background=False), dict(good, max_polls=0), dict(good, max_polls=61), dict(good, exits_on_empty=False)):
            self.assertTrue(any("REQ-0911" in v for v in violations({"polls": [bad]})))

    def test_req1583_done_builders_are_archived_and_read(self):
        bad = {"builders": [{"name": "d", "state": "done"}]}
        good = {"builders": [{"name": "d", "state": "done", "archived": True, "result_read": True}]}
        self.assertEqual(sum("REQ-1583" in v for v in violations(bad)), 2)
        self.assertEqual(violations(good), [])

    def test_req1240_req1243_ready_briefs_kept_at_cap(self):
        bad = {"cap": 14, "backlog": 20, "ready_briefs": 9, "builders": [{"name": f"b{i}", "state": "running", "run_id": "r"} for i in range(13)]}
        self.assertTrue(any("REQ-1240" in v for v in violations(bad)))
        self.assertFalse(any("REQ-1240" in v for v in violations(dict(bad, ready_briefs=14))))

    def test_req1245_open_criticals_are_named(self):
        self.assertTrue(any("REQ-1245" in v for v in violations({"criticals_open": 2, "criticals_named": ["a"]})))
        self.assertEqual(violations({"criticals_open": 2, "criticals_named": ["a", "b"]}), [])

    def test_req1245_gates_run_the_new_checks(self):
        import conduct_check
        got = conduct_check.state_gates({"criticals_open": 2, "builders": [{"name": "d", "state": "done"}]}, 0)["coord_conduct_check"]
        self.assertTrue(any("REQ-1245" in v for v in got) and any("REQ-1583" in v for v in got))

    def test_req1448_hour_has_a_dev_merge_and_a_serverless_run(self):
        only = lambda h: [v for v in violations({"hour": h}) if "REQ-1448" in v]
        self.assertEqual(len(only({"elapsed": True, "dev_merges": 0, "serverless_runs": 0})), 2)
        self.assertEqual(only({"elapsed": True, "dev_merges": 1, "serverless_runs": 3}), [])
        self.assertEqual(only({"elapsed": False, "dev_merges": 0}), [])

    def test_req1449_takeover_has_heartbeat_and_visible_builders(self):
        only = lambda t: [v for v in violations({"takeover": t}) if "REQ-1449" in v]
        self.assertEqual(len(only({"heartbeat_live": False, "builders_visible": False})), 2)
        self.assertEqual(only({"heartbeat_live": True, "builders_visible": True}), [])

    def test_req1450_cap_reply_names_titles_merge_and_eta(self):
        only = lambda c: [v for v in violations({"cap_reply": c}) if "REQ-1450" in v]
        self.assertEqual(len(only({"slot_cap": 11, "titles": ["a"]})), 3)
        self.assertEqual(only({"slot_cap": 2, "titles": ["a", "b"], "merge_planned": "03:00Z", "rc_eta": "05:00Z"}), [])

class Req1254AmrAsksScript(unittest.TestCase):
    def _v(self, body):
        import tempfile
        with tempfile.NamedTemporaryFile("w", suffix=".sh", delete=False) as f:
            f.write(body)
        return violations({"amr_asks_script": f.name})

    def test_stdin_reading_script_is_flagged_with_no_state_flag_needed(self):
        self.assertTrue(any("REQ-1254" in v and "reads stdin" in v for v in self._v('#!/bin/bash\nread -p "ok? " a\necho $1\n')))

    def test_script_without_arguments_is_flagged(self):
        self.assertTrue(any("takes no arguments" in v for v in self._v("#!/bin/bash\necho hi\n")))

    def test_argument_taking_script_passes_and_missing_file_is_flagged(self):
        self.assertEqual(self._v('#!/bin/bash\na="$1"\necho "$a"\n'), [])
        self.assertTrue(any("cannot be read" in v for v in violations({"amr_asks_script": "/nonexistent/amr-asks.sh"})))

    def test_req1448_hour_has_a_dev_merge_and_a_serverless_run(self):
        only = lambda h: [v for v in violations({"hour": h}) if "REQ-1448" in v]
        self.assertEqual(len(only({"elapsed": True, "dev_merges": 0, "serverless_runs": 0})), 2)
        self.assertEqual(only({"elapsed": True, "dev_merges": 1, "serverless_runs": 3}), [])
        self.assertEqual(only({"elapsed": False, "dev_merges": 0}), [])

    def test_req1449_takeover_has_heartbeat_and_visible_builders(self):
        only = lambda t: [v for v in violations({"takeover": t}) if "REQ-1449" in v]
        self.assertEqual(len(only({"heartbeat_live": False, "builders_visible": False})), 2)
        self.assertEqual(only({"heartbeat_live": True, "builders_visible": True}), [])

    def test_req1450_cap_reply_names_titles_merge_and_eta(self):
        only = lambda c: [v for v in violations({"cap_reply": c}) if "REQ-1450" in v]
        self.assertEqual(len(only({"slot_cap": 11, "titles": ["a"]})), 3)
        self.assertEqual(only({"slot_cap": 2, "titles": ["a", "b"], "merge_planned": "03:00Z", "rc_eta": "05:00Z"}), [])


class HourlyFieldsThroughTheGateEntry(unittest.TestCase):
    GOOD = {
        "coordinator": True,
        "hour": {"elapsed": True, "dev_merges": 1, "serverless_runs": 2},
        "takeover": {"heartbeat_live": True, "builders_visible": True},
        "cap_reply": {"slot_cap": 1, "titles": ["a"], "merge_planned": "03:00Z", "rc_eta": "05:00Z"},
    }

    def gate(self, state):
        import json, pathlib, tempfile
        import conduct_check
        with tempfile.TemporaryDirectory() as d:
            (pathlib.Path(d) / "state.json").write_text(json.dumps(state))
            return conduct_check.gates(d)["coord_conduct_check"]

    def only(self, state, req):
        return [v for v in self.gate(state) if req in v]

    def test_req1448_fails_without_hour_and_passes_with_it(self):
        self.assertTrue(self.only({k: v for k, v in self.GOOD.items() if k != "hour"}, "REQ-1448"))
        self.assertTrue(self.only(dict(self.GOOD, hour={"dev_merges": 1}), "REQ-1448"))
        self.assertEqual(self.only(self.GOOD, "REQ-1448"), [])

    def test_req1192_shares_the_hourly_dev_merge_check(self):
        self.assertTrue(self.only({k: v for k, v in self.GOOD.items() if k != "hour"}, "REQ-1448"))
        self.assertTrue(self.only(dict(self.GOOD, hour={"elapsed": True, "serverless_runs": 2}), "REQ-1192"))
        self.assertTrue(self.only(dict(self.GOOD, hour={"elapsed": True, "dev_merges": 0, "serverless_runs": 2}), "REQ-1192"))
        self.assertEqual(self.only(self.GOOD, "REQ-1192"), [])
        self.assertEqual(self.only({"last_dev_merge_age_s": 99999, **self.GOOD}, "REQ-1192"), [])

    def test_req1449_req1450_empty_objects_fail(self):
        self.assertTrue(self.only(dict(self.GOOD, takeover={}), "REQ-1449"))
        self.assertTrue(self.only(dict(self.GOOD, cap_reply={}), "REQ-1450"))

    def test_req1449_fails_without_takeover_and_passes_with_it(self):
        self.assertTrue(self.only({k: v for k, v in self.GOOD.items() if k != "takeover"}, "REQ-1449"))
        self.assertEqual(self.only(self.GOOD, "REQ-1449"), [])

    def test_req1450_fails_without_cap_reply_and_passes_with_it(self):
        self.assertTrue(self.only({k: v for k, v in self.GOOD.items() if k != "cap_reply"}, "REQ-1450"))
        self.assertEqual(self.only(self.GOOD, "REQ-1450"), [])

    def test_req1192_hourly_dev_merge_and_feature_target(self):
        only = lambda st: [v for v in violations(st) if "REQ-1192" in v]
        self.assertTrue(only({"last_dev_merge_age_s": 3601}))
        self.assertEqual(only({"last_dev_merge_age_s": 3600}), [])
        self.assertTrue(only({"features_done": 400, "features_target": 447}))
        self.assertEqual(only({"features_done": 447, "features_target": 447}), [])


class ChildrenCapAndVisibility(unittest.TestCase):
    def only(self, state):
        return [v for v in violations(state) if "REQ-1451" in v]

    def test_req1451_more_children_than_the_cap_is_flagged(self):
        names = [f"w{i}" for i in range(16)]
        self.assertTrue(self.only({"children": {"cap": 14, "names": names}}))
        self.assertEqual(self.only({"children": {"cap": 14, "names": names[:14]}}), [])

    def test_req1451_every_live_builder_must_be_a_visible_child(self):
        builders = [{"name": "w1", "state": "running", "run_id": "r1"}, {"name": "w2", "state": "closed"}]
        self.assertTrue(self.only({"children": {"cap": 1, "names": ["w9"]}, "builders": builders}))
        self.assertEqual(self.only({"children": {"cap": 1, "names": ["w1"]}, "builders": builders}), [])

    def test_req1451_fewer_children_than_the_cap_is_still_flagged(self):
        self.assertTrue(self.only({"children": {"cap": 14, "visible": 11}}))
