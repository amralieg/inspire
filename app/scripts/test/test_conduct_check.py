import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as cc


class Opus(unittest.TestCase):
    # REQ-0878: Opus spend is at most $8 an hour.
    def test_over_cap_flagged(self):
        self.assertTrue(cc.opus_over_cap(15.87))

    def test_at_cap_passes(self):
        self.assertFalse(cc.opus_over_cap(8.0))


class Cutoff(unittest.TestCase):
    # REQ-0880: the M1 compare result is posted by the hard cutoff (HH:MM, same day).
    def test_unposted_or_late_flagged(self):
        self.assertTrue(cc.cutoff_missed(None, "18:00"))
        self.assertTrue(cc.cutoff_missed("18:05", "18:00"))

    def test_on_time_passes(self):
        self.assertFalse(cc.cutoff_missed("17:58", "18:00"))


class Scout(unittest.TestCase):
    # REQ-0886: a batch of 3 or more lookups goes to one scout call.
    def test_unscouted_batch_flagged(self):
        self.assertEqual(cc.haiku_gap([2, 3, 5], {2}), [1])

    def test_small_or_scouted_pass(self):
        self.assertEqual(cc.haiku_gap([2, 3], {1}), [])


class Burn(unittest.TestCase):
    # REQ-0888: burn over $16 an hour pauses one builder, the costliest, and names it.
    def test_over_cap_names_costliest_builder(self):
        self.assertEqual(cc.pause_pick(18.0, {"b1": 2.0, "b2": 5.5, "b3": 1.0}), "b2")

    def test_under_cap_pauses_none(self):
        self.assertIsNone(cc.pause_pick(16.0, {"b1": 2.0}))


class Triage(unittest.TestCase):
    # REQ-0889: every failed run has a fix or a filed defect before any rerun.
    def test_failure_without_fix_or_defect_flagged(self):
        self.assertEqual(cc.untriaged(["mvp", "mvp2"], {"mvp": {"fix": "abc"}}), ["mvp2"])

    def test_all_triaged_pass(self):
        self.assertEqual(cc.untriaged(["mvp"], {"mvp": {"defect": "REQ-1"}}), [])


class Notes(unittest.TestCase):
    # REQ-0890: the coordinator notes get a beat every 30 minutes.
    def test_528_minutes_stale_flagged(self):
        self.assertTrue(cc.notes_stale(0, 528))

    def test_fresh_beat_passes(self):
        self.assertFalse(cc.notes_stale(100, 130))


class OverrunWgen(unittest.TestCase):
    # REQ-0813: a builder past its time budget is closed and replaced.
    def test_overrun_open_flagged(self):
        self.assertEqual(cc.overrun_open([{"id": "w", "elapsed": 700, "budget": 600}]), ["w"])

    def test_closed_or_in_budget_pass(self):
        self.assertEqual(cc.overrun_open([{"id": "w", "elapsed": 700, "budget": 600, "closed": True}, {"id": "x", "elapsed": 5, "budget": 600}]), [])



class ReuseInstall(unittest.TestCase):
    # REQ-0814: the replacing builder reuses the install the closed one proved.
    def test_replacement_without_reuse_flagged(self):
        self.assertEqual(len(cc.replacement_without_reuse([({"id": "n"}, {"installed": True})])), 1)

    def test_reuse_passes(self):
        self.assertEqual(cc.replacement_without_reuse([({"id": "n", "reuses_install": True}, {"installed": True})]), [])



class Placement(unittest.TestCase):
    # REQ-0816: while a worker is at 2x load, new builders go only to the allowed workers.
    def test_placement_off_allowed_flagged(self):
        self.assertEqual(cc.misplaced({"b": "w6"}, {"w6": 2.5, "w10": 0.5}, {"w10", "w11"}), ["b"])

    def test_no_overload_or_allowed_pass(self):
        self.assertEqual(cc.misplaced({"b": "w6"}, {"w6": 1.0}, {"w10"}), [])
        self.assertEqual(cc.misplaced({"b": "w10"}, {"w6": 2.5}, {"w10"}), [])



class Merged(unittest.TestCase):
    # REQ-0817: a builder DONE sha is merged to dev.
    def test_unmerged_flagged(self):
        self.assertEqual(cc.unmerged_done(["f51f0f4", "abc"], {"f51f0f4"}), ["abc"])

    def test_merged_pass(self):
        self.assertEqual(cc.unmerged_done(["f51f0f4"], {"f51f0f4"}), [])



class Unowned(unittest.TestCase):
    # REQ-0819: the open list has 0 unowned rows.
    def test_unowned_flagged(self):
        self.assertEqual(cc.unowned_rows([{"id": "R1"}, {"id": "R2", "owner": "w10"}]), ["R1"])

    def test_all_owned_pass(self):
        self.assertEqual(cc.unowned_rows([{"id": "R2", "owner": "w10"}]), [])



class EtaLine(unittest.TestCase):
    # REQ-0857: every heartbeat carries the RC ETA line in the fixed form.
    LINE = "RC ETA: 18:00Z / features open 30/463 / Critical 0 / High 4 / basis: 6/h, 6 builders"

    def test_missing_or_malformed_flagged(self):
        self.assertTrue(cc.beat_missing_eta("status ok"))
        self.assertTrue(cc.beat_missing_eta("RC ETA: soon"))

    def test_present_passes(self):
        self.assertFalse(cc.beat_missing_eta("x\n" + self.LINE))



class Stall1104(unittest.TestCase):
    # REQ-1104: a builder silent past the limit gets a stall message.
    def test_silent_without_message_flagged(self):
        self.assertEqual(cc.stalled_unmessaged([{"id": "f", "last_seen_min": 0}], 29), ["f"])

    def test_messaged_or_recent_pass(self):
        self.assertEqual(cc.stalled_unmessaged([{"id": "f", "last_seen_min": 0, "stall_sent": True}, {"id": "g", "last_seen_min": 20}], 29), [])



class Handover1115(unittest.TestCase):
    # REQ-1115: a handover is complete only with GO ACK, matching counts and the old crons deleted.
    def test_missing_pieces_flagged(self):
        self.assertEqual(cc.handover_gaps({"go_ack": True}), ["counts_match", "old_crons_deleted"])

    def test_complete_passes(self):
        self.assertEqual(cc.handover_gaps({"go_ack": True, "counts_match": True, "old_crons_deleted": True}), [])



class Stall1118(unittest.TestCase):
    # REQ-1118: the stall check runs on its cadence.
    def test_overdue_flagged(self):
        self.assertTrue(cc.stallcheck_overdue(0, 45))

    def test_on_cadence_passes(self):
        self.assertFalse(cc.stallcheck_overdue(20, 45))



class Idle1125(unittest.TestCase):
    # REQ-1125: a builder idle past the limit is closed and refilled.
    def test_idle_open_flagged(self):
        self.assertEqual(cc.idle_unclosed([{"id": "a", "idle_min": 13.5}, {"id": "b", "idle_min": 8}]), ["a"])

    def test_closed_passes(self):
        self.assertEqual(cc.idle_unclosed([{"id": "a", "idle_min": 13.5, "closed": True}]), [])



class Active1138(unittest.TestCase):
    # REQ-1138: a builder reported active had a tool call within 6 minutes.
    def test_claimed_active_but_stale_flagged(self):
        self.assertEqual(cc.false_active([{"id": "a", "claimed_active": True, "last_tool_min": 0}], 10), ["a"])

    def test_recent_passes(self):
        self.assertEqual(cc.false_active([{"id": "a", "claimed_active": True, "last_tool_min": 8}], 10), [])



class Refill1140(unittest.TestCase):
    # REQ-1140: refills take only feature, Critical or High work.
    def test_medium_refill_flagged(self):
        self.assertEqual(cc.refill_off_scope([{"id": "r", "severity": "Medium"}]), ["r"])

    def test_feature_or_high_pass(self):
        self.assertEqual(cc.refill_off_scope([{"id": "a", "feature": True}, {"id": "b", "severity": "High"}]), [])



class Count1143(unittest.TestCase):
    # REQ-1143: the reported live builder count equals the live builders.
    def test_mismatch_flagged(self):
        self.assertTrue(cc.count_mismatch(3, 1))

    def test_equal_passes(self):
        self.assertFalse(cc.count_mismatch(1, 1))



class Post1144(unittest.TestCase):
    # REQ-1144: the governor post names live N/14, ls-remote evidence, features done/463 and the RC ETA.
    def test_missing_fields_flagged(self):
        self.assertEqual(cc.post_gaps({"live_n_of_14": "14/14"}), ["ls_remote", "features_done_of_463", "rc_eta"])

    def test_complete_passes(self):
        self.assertEqual(cc.post_gaps({"live_n_of_14": 1, "ls_remote": 1, "features_done_of_463": 1, "rc_eta": 1}), [])



class Order1145(unittest.TestCase):
    # REQ-1145: refill is the first action, then the post.
    def test_post_first_flagged(self):
        self.assertTrue(cc.post_before_refill(["post", "refill"]))

    def test_refill_first_passes(self):
        self.assertFalse(cc.post_before_refill(["refill", "post"]))



class Slots1154(unittest.TestCase):
    # REQ-1154: all 14 builder slots are filled.
    def test_eleven_of_fourteen_flagged(self):
        self.assertEqual(cc.empty_slots(11), 3)

    def test_full_passes(self):
        self.assertEqual(cc.empty_slots(14), 0)



class Actions1185(unittest.TestCase):
    # REQ-1185: every handover action is done.
    def test_missing_actions_flagged(self):
        self.assertEqual(cc.handover_actions_missing({"cron_recreated", "refilled"}), ["watchers_relaunched", "walks_closed", "ci_resubmitted"])

    def test_all_done_pass(self):
        self.assertEqual(cc.handover_actions_missing(set(cc.HANDOVER_ACTIONS)), [])



class Checkpoint1186(unittest.TestCase):
    # REQ-1186: the post carries features done/463 and the RC ETA by the deadline.
    def test_missing_or_late_flagged(self):
        self.assertEqual(cc.checkpoint_gaps({"features_done_of_463": 443}, 40, 30), ["rc_eta", "late"])

    def test_complete_on_time_passes(self):
        self.assertEqual(cc.checkpoint_gaps({"features_done_of_463": 1, "rc_eta": 1}, 20, 30), [])



class Green0935(unittest.TestCase):
    # REQ-0935: whatever is green is merged.
    def test_green_unmerged_flagged(self):
        self.assertEqual(cc.green_unmerged([{"id": "a", "green": True}, {"id": "b", "green": True, "merged": True}]), ["a"])

    def test_red_or_merged_pass(self):
        self.assertEqual(cc.green_unmerged([{"id": "c"}]), [])



class Lanes0936(unittest.TestCase):
    # REQ-0936: by the deadline each lane is merged or its blocker is named.
    def test_unresolved_flagged(self):
        self.assertEqual(cc.lanes_unresolved([{"id": "a"}, {"id": "b", "blocker": "K07"}, {"id": "c", "merged": True}], 90, 90), ["a"])

    def test_before_deadline_passes(self):
        self.assertEqual(cc.lanes_unresolved([{"id": "a"}], 10, 90), [])



class Rerun0940(unittest.TestCase):
    # REQ-0940: a rerun starts now on an idle profile instead of queueing.
    def test_queued_with_idle_flagged(self):
        self.assertEqual(cc.queued_with_idle([{"id": "q3", "state": "queued"}], ["my-uae"]), ["q3"])

    def test_running_or_no_idle_pass(self):
        self.assertEqual(cc.queued_with_idle([{"id": "q3", "state": "running"}], ["my-uae"]), [])
        self.assertEqual(cc.queued_with_idle([{"id": "q3", "state": "queued"}], []), [])



class Deadline0943(unittest.TestCase):
    # REQ-0943: merges and the beat land by their deadlines.
    def test_missing_or_late_flagged(self):
        self.assertEqual(cc.deadline_misses({"infographic": 130}, {"infographic": 120, "beat": 110}), ["infographic", "beat"])

    def test_on_time_passes(self):
        self.assertEqual(cc.deadline_misses({"beat": 100}, {"beat": 110}), [])



class Busy0954(unittest.TestCase):
    # REQ-0954: 6 builders are kept busy.
    def test_four_busy_flagged(self):
        self.assertEqual(cc.idle_builder_gap(4), 2)

    def test_six_busy_passes(self):
        self.assertEqual(cc.idle_builder_gap(6), 0)



class Overdue0958(unittest.TestCase):
    # REQ-0958: rows due by a time are done by it.
    def test_overdue_flagged(self):
        self.assertEqual(cc.overdue_rows([{"id": "R425", "due_min": 10}, {"id": "R800", "due_min": 10, "done": True}], 20), ["R425"])

    def test_not_due_passes(self):
        self.assertEqual(cc.overdue_rows([{"id": "R425", "due_min": 30}], 20), [])



class Land0960(unittest.TestCase):
    # REQ-0960: a fix lands as soon as its CI is clean.
    def test_clean_unlanded_flagged(self):
        self.assertEqual(cc.clean_unlanded([{"id": "upg8", "state": "clean"}, {"id": "upg9", "state": "red"}]), ["upg8"])

    def test_landed_passes(self):
        self.assertEqual(cc.clean_unlanded([{"id": "upg8", "state": "clean", "landed": True}]), [])



class Rewalk0967(unittest.TestCase):
    # REQ-0967: after a merge the build is reinstalled and the rows rewalked.
    def test_missing_rewalk_flagged(self):
        self.assertEqual(cc.merge_unwalked([{"id": "m", "reinstalled": True}]), ["m"])

    def test_both_done_passes(self):
        self.assertEqual(cc.merge_unwalked([{"id": "m", "reinstalled": True, "rewalked": True}]), [])



class Asks0976(unittest.TestCase):
    # REQ-0976: a grant the walk needs is in the amr-asks script.
    def test_missing_grant_flagged(self):
        self.assertEqual(cc.grants_not_in_asks(["GRANT SELECT ON answers"], "GRANT USE CATALOG c"), ["GRANT SELECT ON answers"])

    def test_present_passes(self):
        self.assertEqual(cc.grants_not_in_asks(["GRANT SELECT ON answers"], "x GRANT SELECT ON answers y"), [])



class Split0983(unittest.TestCase):
    # REQ-0983: by the deadline the walk has run ids or is split across two profiles.
    def test_no_ids_one_profile_flagged(self):
        self.assertTrue(cc.walk_deadline_gap([], ["my-uae"], True))

    def test_ids_or_split_or_early_pass(self):
        self.assertFalse(cc.walk_deadline_gap(["1"], ["my-uae"], True))
        self.assertFalse(cc.walk_deadline_gap([], ["my-uae", "my-aws"], True))
        self.assertFalse(cc.walk_deadline_gap([], ["my-uae"], False))



class Discover0984(unittest.TestCase):
    # REQ-0984: the walk uses a Discover session with an unvalued row, not the SP-owned table.
    def test_sp_table_plan_flagged(self):
        self.assertTrue(cc.waits_on_sp_table({"source": "sp_owned_table"}))
        self.assertTrue(cc.waits_on_sp_table({"source": "discover"}))

    def test_discover_unvalued_row_passes(self):
        self.assertFalse(cc.waits_on_sp_table({"source": "discover", "discover_session_unvalued_row": True}))

