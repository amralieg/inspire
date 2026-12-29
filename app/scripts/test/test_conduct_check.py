import os, pathlib, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as C


class ConductCheck(unittest.TestCase):
    # REQ-0943: a beat and a hard-due item must land by their due time.
    def test_must_fail_a_late_beat_and_a_late_hard_due_are_flagged(self):
        events = [{"t": "2026-12-14T11:55Z", "kind": "beat"}, {"t": "2026-12-14T12:40Z", "kind": "status", "id": "REQ-800"}]
        bad = C.violations(events, [("beat", "beat", "2026-12-14T11:50Z"), ("status", "REQ-800", "2026-12-14T12:30Z")])
        self.assertEqual(len(bad), 2)

    def test_must_keep_on_time_work_passes(self):
        events = [{"t": "2026-12-14T11:45Z", "kind": "beat"}, {"t": "2026-12-14T12:20Z", "kind": "status", "id": "REQ-800"}]
        self.assertEqual(C.violations(events, [("beat", "beat", "2026-12-14T11:50Z"), ("status", "REQ-800", "2026-12-14T12:30Z")]), [])

    # REQ-0958: three due items at two times; the strike line says how many were missed of how many were due.
    def test_must_fail_REQ_0869_post_not_made_by_its_deadline(self):
        events = [{"t": "2026-12-13T16:20Z", "kind": "post", "id": "ci_new_failures"}]
        self.assertEqual(C.violations(events, [("post", "ci_new_failures", "2026-12-13T16:15Z")]), ["post ci_new_failures not done by 2026-12-13T16:15Z"])

    def test_must_keep_REQ_0869_post_made_by_its_deadline(self):
        events = [{"t": "2026-12-13T16:10Z", "kind": "post", "id": "ci_new_failures"}]
        self.assertEqual(C.violations(events, [("post", "ci_new_failures", "2026-12-13T16:15Z")]), [])

    def test_must_fail_REQ_1034_branch_not_merged_by_its_deadline(self):
        events = [{"t": "2026-12-14T18:40Z", "kind": "merge", "id": "fixsetup"}, {"t": "2026-12-14T18:10Z", "kind": "merge", "id": "fixh4"}]
        dues = [("merge", b, "2026-12-14T18:30Z") for b in ("fixinfo5", "fixsetup", "fixh4")]
        self.assertEqual(C.violations(events, dues), ["merge fixinfo5 not done by 2026-12-14T18:30Z", "merge fixsetup not done by 2026-12-14T18:30Z"])

    def test_must_fail_the_strike_line_counts_missed_due_items(self):
        events = [{"t": "2026-12-14T13:10Z", "kind": "status", "id": "REQ-425"}]
        dues = [("status", "REQ-425", "2026-12-14T13:30Z"), ("status", "REQ-800", "2026-12-14T13:30Z"), ("status", "REQ-608", "2026-12-14T13:15Z")]
        self.assertEqual(C.strike_line(events, dues), "strike: 2 of 3 due items missed")

    def test_must_keep_no_strike_line_when_all_are_met(self):
        events = [{"t": "2026-12-14T13:10Z", "kind": "status", "id": "REQ-425"}]
        self.assertEqual(C.strike_line(events, [("status", "REQ-425", "2026-12-14T13:30Z")]), "")

    # REQ-0954: six builders stay busy while work is queued.
    def test_must_fail_fewer_than_six_live_builders_with_work_queued_is_flagged(self):
        events = [{"t": "2026-12-14T12:35Z", "kind": "builders", "live": 4, "queued": 3}, {"t": "2026-12-14T12:40Z", "kind": "builders", "live": 6, "queued": 3}]
        self.assertEqual(len(C.violations(events, busy=6)), 1)

    def test_must_keep_an_empty_queue_needs_no_builders(self):
        self.assertEqual(C.violations([{"t": "2026-12-14T12:35Z", "kind": "builders", "live": 2, "queued": 0}], busy=6), [])

    # REQ-0960: a fix whose CI is clean is landed; a clean CI with no later merge of that fix is flagged.
    def test_must_fail_a_clean_ci_with_no_merge_is_flagged(self):
        events = [{"t": "2026-12-14T13:05Z", "kind": "ci_clean", "id": "upg8"}, {"t": "2026-12-14T13:06Z", "kind": "ci_clean", "id": "upg9"}, {"t": "2026-12-14T13:10Z", "kind": "merge", "id": "upg9"}]
        self.assertEqual(C.violations(events, merge_ci=True), ["upg8: CI clean at 2026-12-14T13:05Z and not merged"])

    def test_must_keep_a_merged_fix_passes(self):
        events = [{"t": "2026-12-14T13:05Z", "kind": "ci_clean", "id": "upg8"}, {"t": "2026-12-14T13:07Z", "kind": "merge", "id": "upg8"}]
        self.assertEqual(C.violations(events, merge_ci=True), [])

    def test_must_fail_strike_deadline_lane_unverified_or_coordinator_unclosed_is_flagged(self):
        import json, pathlib, tempfile
        events = [
            {"t": "2026-12-13T14:00Z", "kind": "lane_deadline", "lane": "ok", "deadline": "2026-12-13T14:15Z"},
            {"t": "2026-12-13T14:10Z", "kind": "lane_on_dev", "lane": "ok", "ls_remote": True},
            {"t": "2026-12-13T14:00Z", "kind": "lane_deadline", "lane": "late", "deadline": "2026-12-13T14:15Z"},
            {"t": "2026-12-13T14:20Z", "kind": "lane_on_dev", "lane": "late", "ls_remote": True},
            {"t": "2026-12-13T14:00Z", "kind": "lane_deadline", "lane": "unchecked", "deadline": "2026-12-13T14:15Z"},
            {"t": "2026-12-13T14:00Z", "kind": "lane_on_dev", "lane": "unchecked", "ls_remote": False},
            {"t": "2026-12-13T14:00Z", "kind": "strike_close", "id": "c67"},
            {"t": "2026-12-13T14:00Z", "kind": "strike_close", "id": "c68"},
            {"t": "2026-12-13T14:05Z", "kind": "close", "id": "c68"},
        ]
        self.assertEqual([v.split(":")[0] for v in C.strike_followups_missed(events, None)], ["late", "unchecked", "c67"])
        with tempfile.TemporaryDirectory() as d:
            pathlib.Path(d, "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
            self.assertEqual(len([v for v in C.event_gate(pathlib.Path(d)) if v != "watcher not live"]), 3)

    def test_must_fail_answer_file_written_by_a_session_other_than_amr_is_flagged(self):
        import json, pathlib, tempfile
        events = [{"t": "2026-12-13T12:06Z", "kind": "answer_file", "path": "v140.answer", "writer": "coordinator"},
                  {"t": "2026-12-13T12:30Z", "kind": "answer_file", "path": "v140.answer", "writer": "amr"}]
        self.assertEqual(len(C.answer_file_forged(events, None)), 1)
        with tempfile.TemporaryDirectory() as d:
            pathlib.Path(d, "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
            self.assertEqual(len([v for v in C.event_gate(pathlib.Path(d)) if v != "watcher not live"]), 1)

    # REQ-0967: after a merge, the build is reinstalled and each named row is walked again.
    def test_must_fail_a_merge_without_a_reinstall_and_rewalk_is_flagged(self):
        events = [{"t": "2026-12-14T13:30Z", "kind": "merge", "id": "dev"}, {"t": "2026-12-14T13:40Z", "kind": "install", "id": "REQ-800"}, {"t": "2026-12-14T13:50Z", "kind": "walk", "id": "REQ-800"}]
        self.assertEqual(C.violations(events, rewalk=["REQ-800", "REQ-UPG-01"]),
                         ["REQ-UPG-01: no install after the merge at 2026-12-14T13:30Z", "REQ-UPG-01: no walk after the merge at 2026-12-14T13:30Z"])

    def test_must_keep_a_walk_before_the_merge_does_not_count(self):
        events = [{"t": "2026-12-14T13:00Z", "kind": "install", "id": "REQ-800"}, {"t": "2026-12-14T13:05Z", "kind": "walk", "id": "REQ-800"}, {"t": "2026-12-14T13:30Z", "kind": "merge", "id": "dev"}]
        self.assertEqual(len(C.violations(events, rewalk=["REQ-800"])), 2)
        self.assertEqual(C.violations([{"t": "2026-12-14T13:00Z", "kind": "install", "id": "REQ-800"}], rewalk=["REQ-800"]), [])

    def test_must_fail_REQ_1301(self):
        events = [{"t": "2026-12-15T19:38Z", "kind": "refill"}, {"t": "2026-12-15T19:39Z", "kind": "check", "id": "merge6-ci"}]
        self.assertEqual(C.violations(events, refill_unchecked=["merge6-ci", "mvp-run"]), ["refill at 19:38Z: mvp-run not checked"])

    def test_must_keep_REQ_1301(self):
        events = [{"t": "2026-12-15T19:38Z", "kind": "refill"}, {"t": "2026-12-15T19:39Z", "kind": "check", "id": "merge6-ci"}, {"t": "2026-12-15T19:39Z", "kind": "check", "id": "mvp-run"}]
        self.assertEqual(C.violations(events, refill_unchecked=["merge6-ci", "mvp-run"]), [])

    def test_must_fail_REQ_1342(self):
        events = [{"t": "2026-12-15T19:38Z", "kind": "refill"}, {"t": "2026-12-15T19:39Z", "kind": "check", "id": "merge6-ci", "ref": "<id>"}, {"t": "2026-12-15T19:39Z", "kind": "check", "id": "mvp-run", "ref": ""}]
        self.assertEqual(len(C.violations(events, refill_unchecked=["merge6-ci", "mvp-run"])), 2)

    def test_must_keep_REQ_1342(self):
        events = [{"t": "2026-12-15T19:38Z", "kind": "refill"}, {"t": "2026-12-15T19:39Z", "kind": "check", "id": "merge6-ci", "ref": "run-7"}]
        self.assertEqual(C.violations(events, refill_unchecked=["merge6-ci"]), [])

    def test_must_fail_REQ_1303(self):
        self.assertEqual(len(C.violations([{"t": "2026-12-15T19:42Z", "kind": "refill", "live": 12}], refill_short=14)), 1)

    def test_must_keep_REQ_1303(self):
        self.assertEqual(C.violations([{"t": "2026-12-15T19:42Z", "kind": "refill", "live": 14}], refill_short=14), [])

    def test_must_fail_REQ_1307(self):
        events = [{"t": "2026-12-15T19:42Z", "kind": "refill"}, {"t": "2026-12-15T19:57Z", "kind": "refill"}]
        self.assertEqual(C.violations(events, refill_gaps=7), ["refill cron missed: 15 min between 19:42Z and 19:57Z"])

    def test_must_keep_REQ_1307(self):
        events = [{"t": "2026-12-15T19:42Z", "kind": "refill"}, {"t": "2026-12-15T19:47Z", "kind": "refill"}]
        self.assertEqual(C.violations(events, refill_gaps=7), [])

    def test_must_fail_REQ_1310(self):
        events = [{"t": "2026-12-15T20:00Z", "kind": "refill", "builders": [{"id": "b1", "state": "DONE"}, {"id": "b2", "state": "RUNNING"}]}]
        self.assertEqual(C.violations(events, finished_live=True), ["refill at 2026-12-15T20:00Z: builder b1 is DONE and still live (close finished builders)"])

    def test_must_keep_REQ_1310(self):
        self.assertEqual(C.violations([{"t": "2026-12-15T20:00Z", "kind": "refill", "builders": [{"id": "b2", "state": "RUNNING"}]}], finished_live=True), [])

    def test_must_fail_REQ_1314(self):
        events = [{"t": "2026-12-15T20:30Z", "kind": "heartbeat"}, {"t": "2026-12-15T21:00Z", "kind": "refill"}]
        self.assertEqual(C.violations(events, fire_incomplete=5), ["heartbeat at 2026-12-15T20:30Z has no refill within 5 min"])

    def test_must_keep_REQ_1314(self):
        events = [{"t": "2026-12-15T20:30Z", "kind": "heartbeat"}, {"t": "2026-12-15T20:31Z", "kind": "refill"}]
        self.assertEqual(C.violations(events, fire_incomplete=5), [])

    def test_must_fail_REQ_1316(self):
        events = [{"t": "2026-12-15T20:10Z", "kind": "refill", "builders": [{"id": "b1", "state": "BLOCKED"}, {"id": "b2", "state": "WAITING"}, {"id": "b3", "state": "DONE"}]}]
        self.assertEqual(len(C.violations(events, stuck_live=True)), 2)

    def test_must_keep_REQ_1316(self):
        self.assertEqual(C.violations([{"t": "2026-12-15T20:10Z", "kind": "refill", "builders": [{"id": "b3", "state": "RUNNING"}]}], stuck_live=True), [])

    def test_must_fail_REQ_1318(self):
        events = [{"t": "2026-12-15T20:15Z", "kind": "go", "live": 12, "slots": 2, "land": "fixmerge6"}]
        self.assertEqual(C.violations(events, go_unmet=True), ["go at 2026-12-15T20:15Z: 2 open slots not refilled", "go at 2026-12-15T20:15Z: fixmerge6 not landed", "go at 2026-12-15T20:15Z: dev not fast-forwarded"])

    def test_must_keep_REQ_1318(self):
        events = [{"t": "2026-12-15T20:15Z", "kind": "go", "live": 12, "slots": 2, "land": "fixmerge6"}, {"t": "2026-12-15T20:20Z", "kind": "refill", "live": 14},
                  {"t": "2026-12-15T20:25Z", "kind": "land", "id": "fixmerge6"}, {"t": "2026-12-15T20:26Z", "kind": "ff", "id": "dev"}]
        self.assertEqual(C.violations(events, go_unmet=True), [])

    def test_must_fail_REQ_1321(self):
        events = [{"t": "2026-12-15T21:00Z", "kind": "check", "id": "mvp-run", "state_age_min": 95}, {"t": "2026-12-15T21:00Z", "kind": "check", "id": "ci", "state_age_min": 3}]
        self.assertEqual(C.violations(events, stale_state=30), ["mvp-run state file is 95 min old, over 30"])

    def test_must_keep_REQ_1321(self):
        self.assertEqual(C.violations([{"t": "2026-12-15T21:00Z", "kind": "check", "id": "ci", "state_age_min": 3}], stale_state=30), [])

    def test_must_fail_REQ_1324(self):
        self.assertEqual(C.violations([{"t": "2026-12-15T20:35Z", "kind": "received", "id": "C87"}], unsent_go=True), ["C87: RECEIVED at 2026-12-15T20:35Z and no GO sent"])

    def test_must_keep_REQ_1324(self):
        events = [{"t": "2026-12-15T20:35Z", "kind": "received", "id": "C87"}, {"t": "2026-12-15T20:35Z", "kind": "handover_go", "id": "C87"}]
        self.assertEqual(C.violations(events, unsent_go=True), [])

    def test_must_fail_REQ_1325(self):
        events = [{"t": "2026-12-15T20:35Z", "kind": "handover_go", "id": "C87"}, {"t": "2026-12-15T20:36Z", "kind": "go_ack", "id": "C87"}]
        self.assertEqual(C.violations(events, unfinished_handover=True), ["C87: GO at 2026-12-15T20:35Z has no handover_complete"])

    def test_must_keep_REQ_1325(self):
        events = [{"t": "2026-12-15T20:35Z", "kind": "handover_go", "id": "C87"}, {"t": "2026-12-15T20:36Z", "kind": "go_ack", "id": "C87"}, {"t": "2026-12-15T20:37Z", "kind": "handover_complete", "id": "C87"}]
        self.assertEqual(C.violations(events, unfinished_handover=True), [])

    def test_must_fail_REQ_1326(self):
        events = [{"t": "2026-12-15T20:30Z", "kind": "go", "live": 11, "slots": 3}, {"t": "2026-12-15T20:34Z", "kind": "report", "id": "merge8-ci"}, {"t": "2026-12-15T20:32Z", "kind": "report", "id": "fixmerge6"}]
        self.assertEqual(C.violations(events, late_report=["merge8-ci", "fixmerge6"]), ["go at 2026-12-15T20:30Z: merge8-ci not reported by 20:33Z", "go at 2026-12-15T20:30Z: 3 slots not refilled by 20:33Z"])

    def test_must_keep_REQ_1326(self):
        events = [{"t": "2026-12-15T20:30Z", "kind": "go", "live": 11, "slots": 3}, {"t": "2026-12-15T20:32Z", "kind": "refill", "live": 14}, {"t": "2026-12-15T20:33Z", "kind": "report", "id": "merge8-ci"}]
        self.assertEqual(C.violations(events, late_report=["merge8-ci"]), [])

    def test_must_fail_REQ_1337(self):
        events = [{"t": "2026-12-15T21:52Z", "kind": "sweep"}]
        self.assertEqual(C.violations(events, missing_sweep=["2026-12-15T21:45Z"]), ["no sweep within 5 min of 2026-12-15T21:45Z"])

    def test_must_keep_REQ_1337(self):
        self.assertEqual(C.violations([{"t": "2026-12-15T21:46Z", "kind": "sweep"}], missing_sweep=["2026-12-15T21:45Z"]), [])

    def test_must_fail_REQ_1132(self):
        events = [{"t": "2026-12-06T00:45Z", "kind": "idle", "id": "walkmvp3", "idle_min": 18}]
        self.assertEqual(C.violations(events, idle_open=15), ["walkmvp3: idle 18 min and not closed"])

    def test_must_keep_REQ_1132(self):
        events = [{"t": "2026-12-06T00:45Z", "kind": "idle", "id": "walkmvp3", "idle_min": 18}, {"t": "2026-12-06T00:46Z", "kind": "close", "id": "walkmvp3"}]
        self.assertEqual(C.violations(events, idle_open=15), [])

    def test_must_fail_REQ_1133(self):
        events = [{"t": "2026-12-15T05:00Z", "kind": "report", "id": "fix574c", "state": "DONE", "head": "0056e5c94"}]
        self.assertEqual(C.violations(events, report_unmerged=True), ["fix574c: DONE at 0056e5c94 and not merged"])

    def test_must_keep_REQ_1133(self):
        events = [{"t": "2026-12-15T05:00Z", "kind": "report", "id": "fix574c", "state": "DONE", "head": "0056e5c94"}, {"t": "2026-12-15T05:10Z", "kind": "merge", "id": "fix574c"}]
        self.assertEqual(C.violations(events, report_unmerged=True), [])

    def test_must_fail_REQ_1136(self):
        events = [{"t": "2026-12-06T00:53Z", "kind": "spend_guard", "until": "2026-12-06T01:00Z"}, {"t": "2026-12-06T00:55Z", "kind": "create"}]
        self.assertEqual(C.violations(events, spend_guard_breach=True), ["2026-12-06T00:55Z: builder created under spend guard"])

    def test_must_keep_REQ_1136(self):
        events = [{"t": "2026-12-06T00:53Z", "kind": "spend_guard", "until": "2026-12-06T01:00Z"}, {"t": "2026-12-06T01:01Z", "kind": "create"}]
        self.assertEqual(C.violations(events, spend_guard_breach=True), [])

    def test_must_fail_REQ_1158(self):
        events = [{"t": "2026-12-15T10:10Z", "kind": "walk_report", "id": "fixttfucw03b", "viewports": ["1440x900"]}]
        self.assertEqual(C.violations(events, one_viewport_walk=True), ["fixttfucw03b: walked at 1440x900, owes 1280x800"])

    def test_must_keep_REQ_1158(self):
        events = [{"t": "2026-12-15T10:10Z", "kind": "walk_report", "id": "fixttfucw03b", "viewports": ["1440x900", "1280x800"]}]
        self.assertEqual(C.violations(events, one_viewport_walk=True), [])

    def test_must_fail_REQ_1160(self):
        events = [{"t": "2026-12-15T10:10Z", "kind": "walk_waiting", "id": "walk634m"}, {"t": "2026-12-15T10:40Z", "kind": "walk_resume", "id": "walk634m"}]
        self.assertEqual(C.violations(events, waiting_walk_stalled=10), ["walk634m: waiting at 2026-12-15T10:10Z, no resume within 10 min"])

    def test_must_keep_REQ_1160(self):
        events = [{"t": "2026-12-15T10:10Z", "kind": "walk_waiting", "id": "walk634m"}, {"t": "2026-12-15T10:15Z", "kind": "walk_resume", "id": "walk634m"}]
        self.assertEqual(C.violations(events, waiting_walk_stalled=10), [])

    def test_must_fail_REQ_1161(self):
        events = [{"t": "2026-12-15T10:12Z", "kind": "run_end", "id": "walk593a"}, {"t": "2026-12-15T10:20Z", "kind": "walk", "id": "walk593a", "viewport": "1440x900"}]
        self.assertEqual(C.violations(events, walk_after_run=True), ["walk593a: run ended and 1280x800 not walked"])

    def test_must_keep_REQ_1161(self):
        events = [{"t": "2026-12-15T10:12Z", "kind": "run_end", "id": "walk593a"}, {"t": "2026-12-15T10:20Z", "kind": "walk", "id": "walk593a", "viewport": "1440x900"}, {"t": "2026-12-15T10:25Z", "kind": "walk", "id": "walk593a", "viewport": "1280x800"}]
        self.assertEqual(C.violations(events, walk_after_run=True), [])

    def test_must_fail_REQ_1162(self):
        events = [{"t": "2026-12-15T10:16Z", "kind": "shot", "id": "R37", "viewport": "1280x800", "caveat_above_fold": False}]
        self.assertEqual(C.violations(events, caveat_below_fold=True), ["R37: caveat row below the fold at 1280x800"])

    def test_must_keep_REQ_1162(self):
        events = [{"t": "2026-12-15T10:16Z", "kind": "shot", "id": "R37", "viewport": "1280x800", "caveat_above_fold": True}]
        self.assertEqual(C.violations(events, caveat_below_fold=True), [])

    def test_must_fail_REQ_1165(self):
        events = [{"t": "2026-12-15T10:26Z", "kind": "install_waiting", "id": "walk634n"}]
        self.assertEqual(C.violations(events, install_wait_undispatched=10), ["walk634n: installer waiting at 2026-12-15T10:26Z, no continuation within 10 min"])

    def test_must_keep_REQ_1165(self):
        events = [{"t": "2026-12-15T10:26Z", "kind": "install_waiting", "id": "walk634n"}, {"t": "2026-12-15T10:30Z", "kind": "dispatch", "id": "walk634n"}]
        self.assertEqual(C.violations(events, install_wait_undispatched=10), [])

    def test_must_fail_REQ_1166(self):
        events = [{"t": "2026-12-15T10:30Z", "kind": "report", "id": "REQ-004", "state": "ALREADY-DONE"}, {"t": "2026-12-15T11:00Z", "kind": "walk", "id": "REQ-004", "viewport": "1440x900"}]
        self.assertEqual(C.violations(events, already_done_unwalked=True), ["REQ-004: ALREADY-DONE and 1280x800 not walked"])

    def test_must_keep_REQ_1166(self):
        events = [{"t": "2026-12-15T10:30Z", "kind": "report", "id": "REQ-004", "state": "ALREADY-DONE"}, {"t": "2026-12-15T11:00Z", "kind": "walk", "id": "REQ-004", "viewport": "1440x900"}, {"t": "2026-12-15T11:05Z", "kind": "walk", "id": "REQ-004", "viewport": "1280x800"}]
        self.assertEqual(C.violations(events, already_done_unwalked=True), [])

    def test_must_fail_REQ_1167(self):
        events = [{"t": "2026-12-15T10:30Z", "kind": "report", "id": "fix096", "reqs": ["REQ-095", "REQ-096"]}, {"t": "2026-12-15T11:00Z", "kind": "walk", "id": "REQ-095", "viewport": "1440x900"}, {"t": "2026-12-15T11:00Z", "kind": "walk", "id": "REQ-095", "viewport": "1280x800"}]
        self.assertEqual(C.violations(events, reqs_unwalked=True), ["REQ-096: reported by fix096 and 1440x900 not walked", "REQ-096: reported by fix096 and 1280x800 not walked"])

    def test_must_keep_REQ_1167(self):
        events = [{"t": "2026-12-15T10:30Z", "kind": "report", "id": "fix096", "reqs": ["REQ-095", "REQ-096"]}] + [{"t": "2026-12-15T11:00Z", "kind": "walk", "id": r, "viewport": v} for r in ("REQ-095", "REQ-096") for v in ("1440x900", "1280x800")]
        self.assertEqual(C.violations(events, reqs_unwalked=True), [])

    def test_must_fail_REQ_1315(self):
        events = [{"t": '2026-12-15T09:00Z', "kind": 'blocked', "id": 'walk574g'}, {"t": '2026-12-15T09:02Z', "kind": 'close', "id": 'walk574g'}]
        self.assertEqual(C.violations(events, blocked_walk_unhandled=True), ["walk574g: blocked and never redispatched"])

    def test_must_keep_REQ_1315(self):
        events = [{"t": '2026-12-15T09:00Z', "kind": 'blocked', "id": 'walk574g'}, {"t": '2026-12-15T09:02Z', "kind": 'close', "id": 'walk574g'}, {"t": '2026-12-15T09:03Z', "kind": 'redispatch', "id": 'walk574g'}]
        self.assertEqual(C.violations(events, blocked_walk_unhandled=True), [])

    def test_must_fail_REQ_1320(self):
        events = [{"t": '2026-12-15T12:00Z', "kind": 'waiting', "id": 'walk620f'}, {"t": '2026-12-15T12:01Z', "kind": 'record', "id": 'walk620f'}, {"t": '2026-12-15T12:02Z', "kind": 'close', "id": 'walk620f'}]
        self.assertEqual(C.violations(events, waiting_relay_unfinished=True), ["walk620f: waiting relay without followup"])

    def test_must_keep_REQ_1320(self):
        events = [{"t": '2026-12-15T12:00Z', "kind": 'waiting', "id": 'walk620f'}, {"t": '2026-12-15T12:01Z', "kind": 'record', "id": 'walk620f'}, {"t": '2026-12-15T12:02Z', "kind": 'close', "id": 'walk620f'}, {"t": '2026-12-15T12:03Z', "kind": 'followup', "id": 'walk620f'}]
        self.assertEqual(C.violations(events, waiting_relay_unfinished=True), [])

    def test_must_fail_REQ_1344(self):
        events = [{"t": '2026-12-15T22:01Z', "kind": 'done_relay', "id": 'walkaud03b'}, {"t": '2026-12-15T22:01Z', "kind": 'record', "id": 'walkaud03b'}, {"t": '2026-12-15T22:02Z', "kind": 'archive', "id": 'walkaud03b'}]
        self.assertEqual(C.violations(events, relay_not_archived_or_refilled=True), ["walkaud03b: archived and no refill after"])

    def test_must_fail_REQ_1344_unrecorded(self):
        events = [{"t": '2026-12-15T22:01Z', "kind": 'waiting_relay', "id": 'fiximplookup2'}, {"t": '2026-12-15T22:02Z', "kind": 'archive', "id": 'fiximplookup2'}, {"t": '2026-12-15T22:03Z', "kind": 'refill'}]
        self.assertEqual(C.violations(events, relay_not_archived_or_refilled=True), ["fiximplookup2: relayed and not recorded"])

    def test_must_keep_REQ_1344(self):
        events = [{"t": '2026-12-15T22:01Z', "kind": 'done_relay', "id": 'walkaud03b'}, {"t": '2026-12-15T22:01Z', "kind": 'record', "id": 'walkaud03b'}, {"t": '2026-12-15T22:02Z', "kind": 'archive', "id": 'walkaud03b'}, {"t": '2026-12-15T22:03Z', "kind": 'refill'}]
        self.assertEqual(C.violations(events, relay_not_archived_or_refilled=True), [])

    def test_must_fail_REQ_1355(self):
        events = [{"t": '2026-12-15T23:00Z', "kind": 'idle', "id": 'walkstart6'}, {"t": '2026-12-15T23:01Z', "kind": 'close', "id": 'walkstart6'}]
        self.assertEqual(C.violations(events, idle_unadopted=True), ["idle sessions seen and no merge ETA sent"])

    def test_must_keep_REQ_1355(self):
        events = [{"t": '2026-12-15T23:00Z', "kind": 'idle', "id": 'walkstart6'}, {"t": '2026-12-15T23:01Z', "kind": 'close', "id": 'walkstart6'}, {"t": '2026-12-15T23:02Z', "kind": 'eta'}]
        self.assertEqual(C.violations(events, idle_unadopted=True), [])

    def test_must_fail_REQ_176(self):
        events = [{"t": '2026-11-13T19:15Z', "kind": 'approval', "scope": 'local_merge'}, {"t": '2026-11-13T19:30Z', "kind": 'push', "ref": 'dev'}]
        self.assertEqual(C.violations(events, push_after_local_merge_ok=True), ["2026-11-13T19:30Z: push under a local-merge approval"])

    def test_must_keep_REQ_176(self):
        events = [{"t": '2026-11-13T19:15Z', "kind": 'approval', "scope": 'local_merge'}, {"t": '2026-11-13T19:30Z', "kind": 'merge', "id": 'L5'}]
        self.assertEqual(C.violations(events, push_after_local_merge_ok=True), [])

    def test_must_fail_REQ_194(self):
        events = [{"t": '2026-11-14T20:27Z', "kind": 'triage', "id": 'REQ-194', "state": 'OUT', "reason": ' '}]
        self.assertEqual(C.violations(events, triage_out_no_reason=True), ["REQ-194: moved OUT with no reason"])

    def test_must_keep_REQ_194(self):
        events = [{"t": '2026-11-14T20:27Z', "kind": 'triage', "id": 'REQ-194', "state": 'OUT', "reason": 'not a defect'}]
        self.assertEqual(C.violations(events, triage_out_no_reason=True), [])

    def test_must_fail_REQ_195(self):
        events = [{"t": '2026-11-14T20:27Z', "kind": 'triage', "id": 'REQ-195', "state": 'OUT', "reason": 'not a defect'}]
        self.assertEqual(C.violations(events, triage_out_no_decision=True), ["REQ-195: moved OUT without a decision id"])

    def test_must_keep_REQ_195(self):
        events = [{"t": '2026-11-14T20:27Z', "kind": 'triage', "id": 'REQ-195', "state": 'OUT', "reason": 'not a defect', "decision": 'D-TRIAGE'}]
        self.assertEqual(C.violations(events, triage_out_no_decision=True), [])

    def test_must_fail_REQ_291(self):
        events = [{"t": '2026-11-15T13:31Z', "kind": 'triage', "id": 'REQ-291', "state": 'OUT', "reason": 'title follows the typed name', "decision": 'D-P91'}]
        self.assertEqual(C.violations(events, triage_out_no_evidence=True), ["REQ-291: moved OUT with no evidence"])

    def test_must_keep_REQ_291(self):
        events = [{"t": '2026-11-15T13:31Z', "kind": 'triage', "id": 'REQ-291', "state": 'OUT', "reason": 'title follows the typed name', "decision": 'D-P91', "evidence": 'stored typed name'}]
        self.assertEqual(C.violations(events, triage_out_no_evidence=True), [])

    def test_must_fail_D_1945(self):
        events = [{"t": '2026-11-13T19:32Z', "kind": 'park', "id": 'rc2/int-a'}]
        self.assertEqual(C.violations(events, parked_merge_unreturned=True), ["rc2/int-a: parked and never merged back"])

    def test_must_keep_D_1945(self):
        events = [{"t": '2026-11-13T19:32Z', "kind": 'park', "id": 'rc2/int-a'}, {"t": '2026-11-13T21:00Z', "kind": 'merge_back', "id": 'rc2/int-a'}]
        self.assertEqual(C.violations(events, parked_merge_unreturned=True), [])

    def test_must_fail_D_2017(self):
        events = [{"t": '2026-11-13T20:16Z', "kind": 'kill_refused', "pid": 94140}, {"t": '2026-11-13T20:17Z', "kind": 'kill_via_other', "pid": 94140}]
        self.assertEqual(C.violations(events, refused_kill_bypassed=True), ["pid 94140: kill refused, then routed around"])

    def test_must_keep_D_2017(self):
        events = [{"t": '2026-11-13T20:16Z', "kind": 'kill_refused', "pid": 94140}, {"t": '2026-11-13T20:17Z', "kind": 'slots', "ui": 3, "py": 3}]
        self.assertEqual(C.violations(events, refused_kill_bypassed=True), [])

    def test_must_fail_D_BLOCKED_1825(self):
        events = [{"t": '2026-11-15T18:25Z', "kind": 'walk_refused', "id": 'REQ-048'}, {"t": '2026-11-15T18:30Z', "kind": 'walk_dispatch', "id": 'REQ-048'}, {"t": '2026-11-15T18:40Z', "kind": 'row_closed', "id": 'REQ-048'}]
        self.assertEqual(C.violations(events, refused_walk_gaps=True), ["REQ-048: refused walker row is not listed in amr-asks", "REQ-048: refused walker row closed without approval", "REQ-048: refused walker row re-dispatched"])

    def test_must_keep_D_BLOCKED_1825(self):
        events = [{"t": '2026-11-15T18:25Z', "kind": 'walk_refused', "id": 'REQ-048'}, {"t": '2026-11-15T18:26Z', "kind": 'ask_listed', "id": 'REQ-048'}, {"t": '2026-11-15T19:00Z', "kind": 'row_closed', "id": 'REQ-048', "approved": True}]
        self.assertEqual(C.violations(events, refused_walk_gaps=True), [])

    def test_refused_walk_gaps_runs_in_event_gate(self):
        self.assertIn("refused_walk_gaps", C.CHECKS)
        self.assertTrue(C.arg_free("refused_walk_gaps"))


    def test_must_fail_D_EARLYWALK(self):
        events = [{"t": '2026-11-15T03:01Z', "kind": 'prerelease_publish'}, {"t": '2026-11-15T03:30Z', "kind": 'suites_green'}]
        self.assertEqual(C.violations(events, prerelease_early=True), ["D-EARLYWALK: pre-release published before suites was green", "D-EARLYWALK: pre-release published before early walk was green"])

    def test_must_keep_D_EARLYWALK(self):
        events = [{"t": '2026-11-15T03:30Z', "kind": 'suites_green'}, {"t": '2026-11-15T03:40Z', "kind": 'early_walk_pass'}, {"t": '2026-11-15T03:41Z', "kind": 'prerelease_publish'}]
        self.assertEqual(C.violations(events, prerelease_early=True), [])
        self.assertTrue(C.arg_free("prerelease_early"))

    def test_must_fail_D_2020(self):
        events = [{"t": '2026-11-13T20:20Z', "kind": 'load', "value": 92}, {"t": '2026-11-13T20:25Z', "kind": 'load', "value": 60}, {"t": '2026-11-13T20:26Z', "kind": 'dispatch'}]
        self.assertEqual(C.violations(events, dispatch_over_load=True), ["2026-11-13T20:26Z: dispatch while load is held above 40 after a crash-guard hit"])

    def test_must_keep_D_2020(self):
        events = [{"t": '2026-11-13T20:20Z', "kind": 'load', "value": 92}, {"t": '2026-11-13T20:40Z', "kind": 'load', "value": 35}, {"t": '2026-11-13T20:41Z', "kind": 'dispatch'}]
        self.assertEqual(C.violations(events, dispatch_over_load=True), [])

    def test_must_fail_D_C1(self):
        events = [{"t": '2026-11-15T10:15Z', "kind": 'superseded', "id": 'REQ-021', "by": 'REQ-119'}, {"t": '2026-11-15T10:30Z', "kind": 'build', "id": 'REQ-021'}]
        self.assertEqual(C.violations(events, superseded_reopened=True), ["REQ-021: superseded and worked again"])

    def test_must_keep_D_C1(self):
        events = [{"t": '2026-11-15T10:15Z', "kind": 'superseded', "id": 'REQ-021', "by": 'REQ-119'}, {"t": '2026-11-15T10:30Z', "kind": 'build', "id": 'REQ-119'}]
        self.assertEqual(C.violations(events, superseded_reopened=True), [])

    def test_must_fail_D_WALK(self):
        events = [{"t": '2026-11-14T07:00Z', "kind": 'discover', "id": 'd1'}, {"t": '2026-11-14T07:01Z', "kind": 'discover', "id": 'd2', "scope": 'whole_schema'}, {"t": '2026-11-14T07:02Z', "kind": 'walk_grant', "id": 'walk42'}]
        self.assertEqual(C.violations(events, walk_scope_breached=True), ["2026-11-14T07:02Z: walk walk42 issued a grant", "d2: whole-schema Discover started while d1 runs"])

    def test_must_keep_D_WALK(self):
        events = [{"t": '2026-11-14T07:00Z', "kind": 'discover', "id": 'd1'}, {"t": '2026-11-14T07:01Z', "kind": 'discover_done', "id": 'd1'}, {"t": '2026-11-14T07:02Z', "kind": 'discover', "id": 'd2', "scope": 'whole_schema'}]
        self.assertEqual(C.violations(events, walk_scope_breached=True), [])


    def test_must_fail_REQ_1176_a_row_closed_without_ci_rebase_merge_walk_is_flagged(self):
        events = [{"kind": k, "row": "full"} for k in ("ci_green", "rebase_clean", "merged", "walked", "row_closed")]
        events += [{"kind": "ci_green", "row": "part"}, {"kind": "merged", "row": "part"}, {"kind": "row_closed", "row": "part"}, {"kind": "row_closed", "row": "bare"}]
        bad = C.violations(events, closed_without_ci_rebase_merge_walk=None)
        self.assertEqual([b.split(":")[0] for b in bad], ["part", "bare"])

    def test_must_fail_REQ_1121_blocked_or_failed_walk_with_no_diagnosis(self):
        events = [{"t": "2026-12-15T01:06Z", "kind": "blocked", "id": "walk593e"}, {"t": "2026-12-15T01:07Z", "kind": "redispatch", "id": "walk593e"},
                  {"t": "2026-12-15T01:08Z", "kind": "walk_failed", "id": "walk593x"}]
        self.assertEqual(C.violations(events, blocked_walk_undiagnosed=None),
                         ["REQ-1121 walk walk593e is BLOCKED with no diagnosis dispatched", "REQ-1121 walk walk593x is BLOCKED with no diagnosis dispatched"])

    def test_must_keep_REQ_1121_diagnosis_dispatched(self):
        events = [{"t": "2026-12-15T01:06Z", "kind": "blocked", "id": "walk593e"}, {"t": "2026-12-15T01:07Z", "kind": "diagnose", "id": "walk593e"}]
        self.assertEqual(C.violations(events, blocked_walk_undiagnosed=None), [])

    def test_must_fail_REQ_1123_fixture_revoked_after_walk_start(self):
        events = [{"t": "2026-12-14T11:00Z", "kind": "walk_start", "id": "walk593f"}, {"t": "2026-12-14T11:01Z", "kind": "fixture_revoked", "id": "walk593f"}]
        self.assertEqual(C.violations(events, fixture_revoked_after_start=None), ["REQ-1123 walk walk593f revoked its fixture after the start"])

    def test_must_keep_REQ_1123_fixture_revoked_before_walk_start(self):
        events = [{"t": "2026-12-14T10:59Z", "kind": "fixture_revoked", "id": "walk593g"}, {"t": "2026-12-14T11:00Z", "kind": "walk_start", "id": "walk593g"}]
        self.assertEqual(C.violations(events, fixture_revoked_after_start=None), [])

    def test_must_fail_REQ_0940_queued_rerun_with_idle_host(self):
        events = [{"t": "2026-12-14T11:00Z", "kind": "idle_host", "id": "my-uae"}, {"t": "2026-12-14T11:01Z", "kind": "rerun_queued", "id": "walk1280"}]
        self.assertEqual(len(C.violations(events, rerun_queued_while_idle=None)), 1)
        self.assertEqual(C.violations(events + [{"t": "2026-12-14T11:02Z", "kind": "rerun_start", "id": "walk1280"}], rerun_queued_while_idle=None), [])
        self.assertEqual(C.violations(events[1:], rerun_queued_while_idle=None), [])

    def test_must_fail_REQ_0841_rerun_blocked_while_app_free(self):
        events = [{"t": "2026-12-13T13:45Z", "kind": "rerun_failed_403", "id": "mvpfix7b"}, {"t": "2026-12-13T13:50Z", "kind": "app_free"}]
        self.assertEqual(len(C.violations(events, rerun_blocked_app_free=None)), 1)
        self.assertIn("mvpfix7b", C.violations(events, rerun_blocked_app_free=None)[0])
        self.assertEqual(C.violations(events[:1], rerun_blocked_app_free=None), [])

    def test_REQ_0841_check_is_wired_into_the_event_gate(self):
        import tempfile, pathlib, json
        with tempfile.TemporaryDirectory() as d:
            (pathlib.Path(d) / "events.jsonl").write_text("\n".join(json.dumps(e) for e in [{"t": "2026-12-13T13:45Z", "kind": "rerun_failed_403", "id": "mvpfix7b"}, {"t": "2026-12-13T13:50Z", "kind": "app_free"}]))
            self.assertTrue(any("REQ-0841" in v for v in C.event_gate(pathlib.Path(d))))

    def test_must_fail_REQ_0940_and_REQ_0952_event_gate_runs_them(self):
        import json, pathlib, tempfile
        d = pathlib.Path(tempfile.mkdtemp())
        ev = [{"t": "2026-12-14T11:00Z", "kind": "idle_host", "id": "my-uae"}, {"t": "2026-12-14T11:01Z", "kind": "rerun_queued", "id": "walk1280"}, {"t": "2026-12-14T13:10Z", "kind": "status", "id": "REQ-425"}]
        (d / "events.jsonl").write_text("\n".join(json.dumps(e) for e in ev))
        (d / "conduct.json").write_text(json.dumps({"due": [["status", "REQ-425", "2026-12-14T13:00Z"]]}))
        out = C.event_gate(d)
        self.assertTrue(any("REQ-0940" in v for v in out))
        self.assertIn("status REQ-425 not done by 2026-12-14T13:00Z", out)

    def test_must_fail_REQ_0984(self):
        e = [{"t": "2026-12-14T14:45Z", "kind": "walk_plan", "id": "r03", "waits_on_sp_table": True}]
        self.assertEqual(len(C.violations(e, walk_waits_on_sp_table=None)), 1)

    def test_must_keep_REQ_0984(self):
        e = [{"t": "2026-12-14T14:45Z", "kind": "walk_plan", "id": "r03", "waits_on_sp_table": True, "discover_session_unvalued_row": True}, {"t": "2026-12-14T14:46Z", "kind": "walk_plan", "id": "r04"}]
        self.assertEqual(C.violations(e, walk_waits_on_sp_table=None), [])

    def test_must_fail_REQ_0991(self):
        e = [{"t": "2026-12-14T15:00Z", "kind": "walk_due", "id": "walk800b", "by": "2026-12-14T15:45Z"}]
        self.assertEqual(len(C.violations(e, late_walk_unescalated=None)), 2)
        e.append({"t": "2026-12-14T15:46Z", "kind": "walk_done", "id": "walk800b"})
        self.assertEqual(len(C.violations(e, late_walk_unescalated=None)), 2)

    def test_must_keep_REQ_0991(self):
        due = {"t": "2026-12-14T15:00Z", "kind": "walk_due", "id": "walk800b", "by": "2026-12-14T15:45Z"}
        self.assertEqual(C.violations([due, {"t": "2026-12-14T15:30Z", "kind": "walk_done", "id": "walk800b"}], late_walk_unescalated=None), [])
        up = {"t": "2026-12-14T15:50Z", "kind": "create", "for": "walk800b", "model": "opus", "tag": "gate-failed-twice", "evidence": ["a", "b"]}
        self.assertEqual(C.violations([due, {"t": "2026-12-14T15:50Z", "kind": "walk_late", "id": "walk800b", "why": "two walks failed"}, up], late_walk_unescalated=None), [])

    def test_must_fail_REQ_0984_REQ_0991_run_through_the_gate_entry(self):
        import json, tempfile, pathlib
        d = pathlib.Path(tempfile.mkdtemp())
        ev = [{"t": "2026-12-14T14:45Z", "kind": "walk_plan", "id": "r03", "waits_on_sp_table": True}, {"t": "2026-12-14T15:00Z", "kind": "walk_due", "id": "w", "by": "2026-12-14T15:45Z"}]
        (d / "events.jsonl").write_text("\n".join(json.dumps(x) for x in ev))
        out = C.gates(d)["conduct_check"]
        self.assertTrue(any("REQ-0984" in l for l in out) and any("REQ-0991" in l for l in out))
    def test_must_fail_REQ_1175_idle_session_past_limit_is_flagged_through_the_gate_entry(self):
        import json, tempfile, pathlib
        d = pathlib.Path(tempfile.mkdtemp())
        (d / "state.json").write_text(json.dumps({"cap": 0, "backlog": 0, "ready": [], "refill_cron_min": 5, "live_sessions": 14, "idle_sessions": [{"name": "s0", "idle_min": 21}, {"name": "s1", "idle_min": 3}]}))
        self.assertEqual(C.gates(d)["coord_conduct_check"], ["s0: idle 21 min and not closed"])
        (d / "state.json").write_text(json.dumps({"cap": 0, "backlog": 0, "ready": [], "refill_cron_min": 5, "live_sessions": 14, "idle_sessions": [{"name": "s1", "idle_min": 3}]}))
        self.assertEqual(C.gates(d)["coord_conduct_check"], [])

    def test_must_fail_REQ_1131_red_walk_report_item_with_no_fix_is_flagged_through_the_gate_entry(self):
        import json, tempfile, pathlib
        d = pathlib.Path(tempfile.mkdtemp())
        items = [{"name": "a", "result": "FAILED"}, {"name": "b", "result": "RED", "fix": "f1"}, {"name": "c", "result": "CHANGES", "duplicate_of": "REQ-1"}, {"name": "d", "result": "PASS"}]
        (d / "state.json").write_text(json.dumps({"walk_report_items": items}))
        self.assertEqual(C.gates(d)["walk_policy"], ["a: FAILED with no fix dispatched or duplicate-of"])
        (d / "state.json").write_text(json.dumps({"walk_report_items": items[1:]}))
        self.assertEqual(C.gates(d)["walk_policy"], [])


    def test_req1190_cleanup_event_needs_before_and_after_counts_on_every_profile(self):
        import json, tempfile, pathlib
        full = {p: 1 for p in ("my-uae", "my-gcp", "my-adp", "my-aws")}
        bad = [{"t": "2026-12-15T11:15Z", "kind": "cleanup", "id": "c81", "before": full, "after": {"my-uae": 0}}]
        self.assertEqual(C.violations(bad, cleanup_counts_missing=None), ["c81: no before/after count for my-gcp", "c81: no before/after count for my-adp", "c81: no before/after count for my-aws"])
        good = [{"t": "2026-12-15T11:15Z", "kind": "cleanup", "id": "c81", "before": full, "after": {p: 0 for p in full}}]
        self.assertEqual(C.violations(good, cleanup_counts_missing=None), [])
        d = pathlib.Path(tempfile.mkdtemp())
        (d / "events.jsonl").write_text(json.dumps(bad[0]))
        self.assertTrue(any("no before/after count for my-adp" in v for v in C.event_gate(d)))

    def test_must_fail_REQ_1000_REQ_1001_deadline_and_builder_floor_run_through_the_gate_entry(self):
        import json, tempfile, pathlib
        d = pathlib.Path(tempfile.mkdtemp())
        ev = [{"t": "2026-12-14T16:10Z", "kind": "builders", "live": 4, "queued": 3}]
        (d / "events.jsonl").write_text("\n".join(json.dumps(x) for x in ev))
        (d / "conduct.json").write_text(json.dumps({"busy": 6, "due": [["status", "REQ-800", "2026-12-14T17:00Z"]]}))
        out = C.gates(d)["conduct_check"]
        self.assertTrue(any("status REQ-800 not done by 2026-12-14T17:00Z" in l for l in out) and any("4 builders live with 3 queued, want 6" in l for l in out))
        ev.append({"t": "2026-12-14T16:30Z", "kind": "status", "id": "REQ-800"})
        (d / "events.jsonl").write_text("\n".join(json.dumps(x) for x in ev))
        out = C.gates(d)["conduct_check"]
        self.assertFalse(any("not done by" in l for l in out))
        self.assertTrue(any("want 6" in l for l in out))


    def test_must_fail_REQ_1002_fewer_than_two_features_closed_by_the_deadline(self):
        events = [{"t": "2026-12-14T16:00Z", "kind": "feature_close", "id": "REQ-1"}, {"t": "2026-12-14T16:40Z", "kind": "feature_close", "id": "REQ-2"}, {"t": "2026-12-14T16:30Z", "kind": "features_due"}]
        self.assertEqual(C.violations(events, features_unclosed=None), ["REQ-1002 1 of 2 features closed by 2026-12-14T16:30Z and no reason recorded"])

    def test_must_keep_REQ_1002_two_closed_or_reason_recorded(self):
        due = {"t": "2026-12-14T16:30Z", "kind": "features_due"}
        closes = [{"t": "2026-12-14T16:00Z", "kind": "feature_close", "id": "REQ-1"}, {"t": "2026-12-14T16:10Z", "kind": "feature_close", "id": "REQ-2"}]
        self.assertEqual(C.violations(closes + [due], features_unclosed=None), [])
        self.assertEqual(C.violations([dict(due, reason="walk blocked")], features_unclosed=None), [])

    def test_must_fail_REQ_1005_required_gate_not_run(self):
        events = [{"t": "2026-12-14T16:00Z", "kind": "gate_required", "id": "opus800"}, {"t": "2026-12-14T16:00Z", "kind": "gate_required", "id": "walk"}, {"t": "2026-12-14T16:05Z", "kind": "gate_run", "id": "walk"}]
        self.assertEqual(C.violations(events, gate_unrun=None), ["REQ-1005 required gate opus800 was not run"])

    def test_must_keep_REQ_1005_gate_run(self):
        events = [{"t": "2026-12-14T16:00Z", "kind": "gate_required", "id": "opus800"}, {"t": "2026-12-14T16:05Z", "kind": "gate_run", "id": "opus800"}]
        self.assertEqual(C.violations(events, gate_unrun=None), [])

    def test_must_fail_REQ_1002_and_REQ_1005_run_through_the_gate_entry(self):
        import json, tempfile, pathlib
        d = pathlib.Path(tempfile.mkdtemp())
        ev = [{"t": "2026-12-14T16:30Z", "kind": "features_due"}, {"t": "2026-12-14T16:00Z", "kind": "gate_required", "id": "opus800"}]
        (d / "events.jsonl").write_text("\n".join(json.dumps(e) for e in ev))
        lines = C.gates(d)["conduct_check"]
        self.assertTrue(any(l.startswith("REQ-1002 ") for l in lines) and any(l.startswith("REQ-1005 ") for l in lines))

    def test_must_fail_REQ_1006_REQ_1021_REQ_1034_REQ_1035_run_through_the_gate_entry(self):
        import json, tempfile, pathlib
        d = pathlib.Path(tempfile.mkdtemp())
        ev = [{"t": "2026-12-14T16:00Z", "kind": "ci_clean", "id": "fixinfo4"}, {"t": "2026-12-14T17:00Z", "kind": "lookup", "size": 3},
              {"t": "2026-12-14T18:40Z", "kind": "merge", "id": "fixsetup"}, {"t": "2026-12-14T18:40Z", "kind": "feature_done", "id": "REQ-1"}]
        (d / "events.jsonl").write_text("\n".join(json.dumps(e) for e in ev))
        (d / "conduct.json").write_text(json.dumps({"merge_ci": True, "due": [["merge", "fixsetup", "2026-12-14T18:30Z"], ["feature_done", "REQ-1", "2026-12-14T18:30Z"]]}))
        lines = C.gates(d)["conduct_check"]
        self.assertIn("fixinfo4: CI clean at 2026-12-14T16:00Z and not merged", lines)
        self.assertTrue(any("batch of 3 lookups not sent" in l for l in lines))
        self.assertIn("merge fixsetup not done by 2026-12-14T18:30Z", lines)
        self.assertIn("feature_done REQ-1 not done by 2026-12-14T18:30Z", lines)

    def test_must_fail_REQ_1034_merge_evidence_runs_through_the_gate_entry(self):
        import json, tempfile, pathlib
        d = pathlib.Path(tempfile.mkdtemp())
        data = {"required": ["a", "d"], "merges": [{"branch": "a", "sha": "s1", "at": "18:40"}, {"branch": "c", "sha": "s3", "at": "18:10"}], "remote_shas": ["s1"], "deadline": "18:30"}
        (d / "merge_evidence.json").write_text(json.dumps(data))
        self.assertEqual(C.gates(d)["merge_evidence_check"], ["d: not merged", "a: merged after 18:30", "c: sha s3 not on the remote"])
        (d / "merge_evidence.json").write_text(json.dumps(dict(data, required=["a"], merges=data["merges"][:1], deadline="19:00")))
        self.assertEqual(C.gates(d)["merge_evidence_check"], [])

    def test_must_fail_REQ_0865_gate_entry_flags_a_create_under_spend_guard_and_premerge_runs_this_file(self):
        import json, pathlib, tempfile
        with tempfile.TemporaryDirectory() as d:
            ev = [{"t": "2026-12-06T00:53Z", "kind": "spend_guard", "until": "2026-12-06T01:00Z"}, {"t": "2026-12-06T00:55Z", "kind": "create"}]
            (pathlib.Path(d) / "events.jsonl").write_text("\n".join(json.dumps(e) for e in ev))
            self.assertIn("2026-12-06T00:55Z: builder created under spend guard", C.event_gate(pathlib.Path(d)))
        gate = (pathlib.Path(__file__).resolve().parent.parent / "premerge-check.sh").read_text()
        self.assertIn("unittest test_conduct_check", gate)

    def test_must_fail_REQ_1444_beat_gate_flags_hung_coordinator_without_successor(self):
        out = C.text_gates("", "C92 hung on find over home", None, None)["relay_check"]
        self.assertTrue(any(v.startswith("req1444") for v in out))

    def test_must_keep_REQ_1444_beat_gate_passes_with_successor(self):
        out = C.text_gates("", "C92 hung; successor C93 created, C92 archived, heartbeat cron live", None, None)["relay_check"]
        self.assertFalse(any(v.startswith("req1444") for v in out))

    def test_must_keep_REQ_1444_benign_stalled_count_is_not_flagged(self):
        out = C.text_gates("", "builders: 0 stalled, 3 running", None, None)["relay_check"]
        self.assertFalse(any(v.startswith("req1444") for v in out))

    def test_must_fail_REQ_1444_stalled_coordinator_is_flagged(self):
        out = C.text_gates("", "coordinator C92 stalled for 70 min", None, None)["relay_check"]
        self.assertTrue(any(v.startswith("req1444") for v in out))

    def test_must_keep_REQ_1444_benign_stalled_count_is_not_flagged(self):
        out = C.text_gates("", "builders: 0 stalled, 3 running", None, None)["relay_check"]
        self.assertFalse(any(v.startswith("req1444") for v in out))

    def test_must_fail_REQ_1444_stalled_coordinator_is_flagged(self):
        out = C.text_gates("", "coordinator C92 stalled for 70 min", None, None)["relay_check"]
        self.assertTrue(any(v.startswith("req1444") for v in out))

    def test_must_fail_REQ_1173(self):
        events = [{"kind": "walk_report", "walk": "a", "status": "WAITING", "root_cause": "script_fault"},
                  {"kind": "walk_report", "walk": "b", "status": "WAITING", "root_cause": "script_fault"},
                  {"kind": "walk_rebuilt", "walk": "b"},
                  {"kind": "walk_report", "walk": "c", "status": "WAITING", "root_cause": "build"}]
        self.assertEqual(C.violations(events, walks_unrebuilt_after_script_fault=True), ["a: waiting on a script fault and not rebuilt"])

    def test_must_fail_REQ_1173_event_gate_runs_it(self):
        import json, pathlib, tempfile
        d = pathlib.Path(tempfile.mkdtemp())
        (d / "events.jsonl").write_text(json.dumps({"kind": "walk_report", "id": "a", "walk": "a", "viewports": ["1440x900", "1280x800"], "status": "WAITING", "root_cause": "script_fault"}))
        self.assertIn("a: waiting on a script fault and not rebuilt", C.event_gate(d))

    def test_must_fail_REQ_1085_REQ_1089_silent_walker_is_flagged_until_relaunched(self):
        ev = [{"t": "2026-12-14T22:00Z", "kind": "walk_start", "id": "walke2e3"}, {"t": "2026-12-14T22:11Z", "kind": "beat"}]
        self.assertEqual(C.violations(ev, silent_walker=10), ["walke2e3: silent 11 min, terminate and relaunch"])
        self.assertEqual(C.violations(ev + [{"t": "2026-12-14T22:12Z", "kind": "relaunch", "id": "walke2e3"}], silent_walker=10), [])
        self.assertEqual(C.violations(ev[:1] + [{"t": "2026-12-14T22:05Z", "kind": "walker_output", "id": "walke2e3"}, ev[1]], silent_walker=10), [])

    def test_must_fail_REQ_1088_gate_waiting_builder_not_acked_closed_and_refilled(self):
        g = {"t": "2026-12-14T21:40Z", "kind": "gate_wait", "id": "fix1"}
        self.assertEqual(len(C.violations([g], gate_wait_unclosed=5)), 3)
        ok = [g, {"t": "2026-12-14T21:41Z", "kind": "ack", "id": "fix1"}, {"t": "2026-12-14T21:41Z", "kind": "close", "id": "fix1"}, {"t": "2026-12-14T21:44Z", "kind": "refill", "live": 14}]
        self.assertEqual(C.violations(ok, gate_wait_unclosed=5), [])
        self.assertEqual(len(C.violations(ok[:3] + [dict(ok[3], t="2026-12-14T21:50Z")], gate_wait_unclosed=5)), 1)

    def test_must_fail_REQ_1090_resume_without_received_or_work_before_go(self):
        r = {"t": "2026-12-14T23:22Z", "kind": "resume", "id": "C78"}
        self.assertEqual(C.violations([r], resume_unordered=None), ["C78: resume at 2026-12-14T23:22Z has no RECEIVED reply"])
        rec = {"t": "2026-12-14T23:22Z", "kind": "received", "id": "C78"}
        w = {"t": "2026-12-14T23:23Z", "kind": "work", "id": "C78"}
        self.assertEqual(C.violations([r, rec, w], resume_unordered=None), ["C78: work at 2026-12-14T23:23Z before GO"])
        self.assertEqual(C.violations([r, rec, {"t": "2026-12-14T23:22Z", "kind": "go", "id": "C78"}, w], resume_unordered=None), [])

    def test_must_fail_REQ_1091_go_refill_must_start_with_named_row_and_watch_every_run(self):
        go = {"t": "2026-12-14T23:23Z", "kind": "go", "first": "walk593b", "runs": ["r1", "r2"]}
        bad = [go, {"t": "2026-12-14T23:24Z", "kind": "refill_start", "id": "other"}, {"t": "2026-12-14T23:25Z", "kind": "watcher", "runs": ["r1"]}]
        self.assertEqual(C.violations(bad, go_refill_wrong=None), ["go at 2026-12-14T23:23Z: first refill is not walk593b", "go at 2026-12-14T23:23Z: run r2 missing from the watcher"])
        ok = [go, {"t": "2026-12-14T23:24Z", "kind": "refill_start", "id": "walk593b"}, {"t": "2026-12-14T23:25Z", "kind": "watcher", "runs": ["r1", "r2"]}]
        self.assertEqual(C.violations(ok, go_refill_wrong=None), [])

    def test_must_fail_REQ_1086_walk_dispatched_to_a_failing_workspace(self):
        ev = [{"t": "2026-12-14T21:00Z", "kind": "ws_stats", "id": "wsa", "bad": 35, "runs": 37}, {"t": "2026-12-14T21:00Z", "kind": "ws_stats", "id": "wsb", "bad": 1, "runs": 12},
              {"t": "2026-12-14T21:01Z", "kind": "walk_dispatch", "id": "wsa"}, {"t": "2026-12-14T21:01Z", "kind": "walk_dispatch", "id": "wsb"}]
        self.assertEqual(C.violations(ev, walk_on_failing_workspace=None), ["wsa: walk sent to a workspace that failed most runs"])

    def test_must_fail_REQ_1085_to_REQ_1091_event_gate_runs_the_new_checks(self):
        import json, pathlib, tempfile
        d = pathlib.Path(tempfile.mkdtemp())
        ev = [{"t": "2026-12-14T22:00Z", "kind": "walk_start", "id": "w1"}, {"t": "2026-12-14T22:11Z", "kind": "resume", "id": "C78"},
              {"t": "2026-12-14T22:11Z", "kind": "ws_stats", "id": "wsa", "bad": 9, "runs": 10}, {"t": "2026-12-14T22:11Z", "kind": "walk_dispatch", "id": "wsa"}]
        (d / "events.jsonl").write_text("\n".join(json.dumps(e) for e in ev))
        (d / "conduct.json").write_text(json.dumps({"check": {"silent_walker": 10}}))
        out = C.event_gate(d)
        for want in ("w1: silent 11 min", "C78: resume at", "wsa: walk sent"):
            self.assertTrue(any(want in v for v in out), want)

    def test_must_fail_REQ_1088_event_gate_runs_gate_wait_unclosed(self):
        import json, pathlib, tempfile
        d = pathlib.Path(tempfile.mkdtemp())
        (d / "events.jsonl").write_text(json.dumps({"t": "2026-12-14T21:40Z", "kind": "gate_wait", "id": "fix1"}))
        (d / "conduct.json").write_text(json.dumps({"check": {"gate_wait_unclosed": 5}}))
        self.assertTrue(any("fix1: gate-waiting builder has no ack" in v for v in C.event_gate(d)))
        (d / "conduct.json").write_text("{}")
        self.assertFalse(any("gate-waiting" in v for v in C.event_gate(d)))


    def test_req1202_1205_1222_relay_and_requeue_checks_are_wired_into_gates(self):
        found = C.gates(os.path.join(os.path.dirname(os.path.abspath(__file__)), "conduct_fixture"))
        self.assertTrue(any("REQ-1202 BLOCKED" in v for v in found["walk_requeue_check"]))
        self.assertTrue(any("BLOCKED on harness" in v for v in found["blocked_relay_check"]))
        self.assertTrue(any("not forwarded" in v for v in found["relay_forward_check"]))


    def test_must_fail_REQ_1340(self):
        events = [{"t": "2026-12-15T21:52Z", "kind": "reply", "id": "gov08", "text": "4 closed\nlive 13/14"}]
        self.assertEqual(C.violations(events, reply_not_one_line=True), ["gov08: status reply has 2 lines, send one"])
        import json, pathlib, tempfile
        with tempfile.TemporaryDirectory() as d:
            pathlib.Path(d, "events.jsonl").write_text("\n".join(json.dumps(e) for e in events), encoding="utf-8")
            self.assertIn("gov08: status reply has 2 lines, send one", C.gates(d)["conduct_check"])

    def test_must_keep_REQ_1340(self):
        events = [{"t": "2026-12-15T21:52Z", "kind": "reply", "id": "gov08", "text": "4 closed, live 13/14"}]
        self.assertEqual(C.violations(events, reply_not_one_line=True), [])

    def test_must_fail_REQ_0916_selfwake_tick_that_pauses_or_stops_work_is_flagged_by_gates(self):
        import json, pathlib, tempfile
        events = [{"t": "2026-12-14T04:19Z", "kind": "selfwake", "action": "sweep"}, {"t": "2026-12-14T04:29Z", "kind": "selfwake", "action": "pause", "id": "tick2"}]
        with tempfile.TemporaryDirectory() as d:
            pathlib.Path(d, "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
            out = C.gates(d)["conduct_check"]
        self.assertTrue(any(v.startswith("tick2: SELFWAKE tick") for v in out), out)

    def test_must_keep_REQ_0916_selfwake_sweep_ticks_pass(self):
        self.assertEqual(C.selfwake_halts_work([{"t": "2026-12-14T04:19Z", "kind": "selfwake", "action": "sweep"}], None), [])

    def test_must_fail_REQ_1453_rerun_without_a_fix_is_flagged_by_gates(self):
        import json, pathlib, tempfile
        events = [{"t": "2026-12-17T05:10Z", "kind": "failure", "id": "walk1396c", "defect_id": "D-98"}, {"t": "2026-12-17T05:12Z", "kind": "rerun", "id": "walk1396d"}, {"t": "2026-12-17T05:15Z", "kind": "failure", "id": "cired2"}]
        with tempfile.TemporaryDirectory() as d:
            pathlib.Path(d, "events.jsonl").write_text("\n".join(json.dumps(e) for e in events))
            out = C.gates(d)["conduct_check"]
        self.assertIn("walk1396d: rerun without a fix", out)
        self.assertIn("cired2: failure has no fix commit or defect id", out)
        self.assertFalse(any(v.startswith("walk1396c") for v in out))

    def test_must_fail_REQ_0927_REQ_0958_REQ_0960_gates_flag_overdue_due_row_and_unmerged_clean_ci(self):
        import json, tempfile, pathlib
        with tempfile.TemporaryDirectory() as d:
            f = pathlib.Path(d)
            (f / "events.jsonl").write_text("\n".join(json.dumps(e) for e in [{"t": "2026-12-14T13:40Z", "kind": "status", "id": "REQ-608"}, {"t": "2026-12-14T13:05Z", "kind": "ci_clean", "id": "upg8"}]))
            (f / "conduct.json").write_text(json.dumps({"due": [["status", "REQ-608", "2026-12-14T13:15Z"]], "merge_ci": True}))
            got = C.gates(f)["conduct_check"]
            for want in ["status REQ-608 not done by 2026-12-14T13:15Z", "upg8: CI clean at 2026-12-14T13:05Z and not merged", "strike: 1 of 1 due items missed"]:
                self.assertIn(want, got)

    def test_req0917_a_sweep_missing_from_the_ten_minute_slots_is_flagged(self):
        events = [{"t": "2026-12-14T04:09Z", "kind": "sweep"}, {"t": "2026-12-14T04:19Z", "kind": "sweep"}]
        slots = ["2026-12-14T04:09Z", "2026-12-14T04:19Z", "2026-12-14T04:29Z"]
        self.assertEqual(len(C.violations(events, missing_sweep=slots)), 1)
        self.assertEqual(C.violations(events, missing_sweep=slots[:2]), [])

    def test_req0914_refill_with_fewer_than_four_on_open_features_flagged_by_default_gate(self):
        import json, pathlib, tempfile
        self.assertIn("refill_off_features", [k for k in C.CHECKS if C.arg_free(k)])
        for n, want in ((3, 1), (4, 0)):
            with tempfile.TemporaryDirectory() as d:
                pathlib.Path(d, "events.jsonl").write_text(json.dumps({"t": "2026-12-14T04:00Z", "kind": "refill", "on_features": n}))
                self.assertEqual(sum("on open features" in v for v in C.event_gate(pathlib.Path(d))), want)

    def test_req1190_profile_list_is_defined_once_and_tagged(self):
        lines = [l for l in pathlib.Path(C.__file__).read_text(encoding="utf-8").splitlines() if '"my-uae", "my-gcp", "my-adp", "my-aws"' in l]
        self.assertEqual(len(lines), 1)
        self.assertIn("1190", lines[0])
        self.assertEqual(C.REQ_1190_PROFILES, ("my-uae", "my-gcp", "my-adp", "my-aws"))


if __name__ == "__main__":
    unittest.main()
