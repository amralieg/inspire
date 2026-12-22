import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coordinator_conduct_check import heartbeat_gaps, main, rc_cut_blockers, selfwake_violations, unscouted_batches, missing_ledger_rows, forbidden_merge_violations, merge_violations, gate_unrun, features_closed_violations, builder_count_violations, escalation_missing, wipe_unlogged, next_beat_violations, devbase_violations, burn_violations

import contextlib, io, json as _json


def cli(state):
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
        _json.dump({'features_closed': 2, 'live_builders': 14, 'builder_target': 14, 'ready_briefs': 14, **state}, f)
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = main(['--state', f.name])
    os.unlink(f.name)
    return code, out.getvalue()


class HeartbeatCadence(unittest.TestCase):
    def test_a_gap_over_fifteen_minutes_is_flagged(self):
        gaps = heartbeat_gaps(['2026-11-12T20:00:00Z', '2026-11-12T20:14:00Z', '2026-11-12T20:40:00Z'])
        self.assertEqual(len(gaps), 1)

    def test_a_steady_fifteen_minute_cadence_passes(self):
        self.assertEqual(heartbeat_gaps(['2026-11-12T20:00:00Z', '2026-11-12T20:15:00Z', '2026-11-12T20:30:00Z']), [])

    def test_cli_exits_nonzero_on_a_gap(self):
        with tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False) as f:
            f.write('2026-11-12T20:00:00Z\n2026-11-12T21:00:00Z\n')
        self.assertEqual(main(['--heartbeats', f.name]), 1)
        os.unlink(f.name)


LEDGER = '''| REQ-1 | a | b | DONE |  | ask | ev | RC2 |  | feature | - |
| REQ-2 | a | b | OPEN |  | ask | ev | RC2 |  | feature | - |
| REQ-3 | a | b | OPEN |  | ask | ev | not in RC2 scope |  | feature | - |
| REQ-4 | a | b | OUT |  | ask | ev | RC2 |  | feature | - |
'''


class RcCut(unittest.TestCase):
    def test_an_open_in_scope_row_blocks_the_cut(self):
        self.assertEqual(rc_cut_blockers(LEDGER), ['REQ-2'])

    def test_closed_and_out_of_scope_rows_pass(self):
        self.assertEqual(rc_cut_blockers(LEDGER.replace('| OPEN |  | ask | ev | RC2', '| DONE |  | ask | ev | RC2')), [])


class Selfwake(unittest.TestCase):
    def test_an_unacted_done_blocked_or_stalled_builder_is_flagged(self):
        beat = {'at': 't1', 'builders': [{'id': 'a', 'state': 'DONE', 'acted': True}, {'id': 'b', 'state': 'BLOCKED'}, {'id': 'c', 'state': 'stalled'}, {'id': 'd', 'state': 'RUNNING'}]}
        self.assertEqual(len(selfwake_violations([beat])), 2)

    def test_a_paused_sweep_is_flagged(self):
        self.assertEqual(len(selfwake_violations([{'at': 't1', 'paused': True}])), 1)

    def test_a_clean_sweep_passes(self):
        self.assertEqual(selfwake_violations([{'at': 't1', 'builders': [{'id': 'a', 'state': 'DONE', 'acted': True}]}]), [])


class Burn(unittest.TestCase):
    def test_a_spawn_at_the_ceiling_is_flagged(self):
        self.assertEqual(len(burn_violations([{'at': 't', 'spawned': 1, 'burn_per_hour': 16, 'ceiling': 16}])), 1)

    def test_a_spawn_under_the_ceiling_or_no_spawn_passes(self):
        self.assertEqual(burn_violations([{'at': 't', 'spawned': 1, 'burn_per_hour': 10, 'ceiling': 16}, {'at': 'u', 'spawned': 0, 'burn_per_hour': 20, 'ceiling': 16}]), [])


class Devbase(unittest.TestCase):
    def test_a_compare_against_another_run_is_flagged(self):
        self.assertEqual(len(devbase_violations([{'at': 't', 'devbase_quoted': 'r1', 'compares': [{'id': 'c1', 'devbase': 'r0'}, {'id': 'c2', 'devbase': 'r1'}]}])), 1)

    def test_every_compare_on_the_quoted_run_passes(self):
        self.assertEqual(devbase_violations([{'at': 't', 'devbase_quoted': 'r1', 'compares': [{'id': 'c1', 'devbase': 'r1'}]}]), [])


class NextBeat(unittest.TestCase):
    def test_a_late_beat_is_flagged(self):
        self.assertEqual(len(next_beat_violations([{'at': '2026-12-14T19:00Z', 'next_beat': '2026-12-14T19:15Z'}, {'at': '2026-12-14T19:30Z', 'next_beat': '2026-12-14T19:45Z'}])), 1)

    def test_a_missing_next_beat_is_flagged(self):
        self.assertEqual(len(next_beat_violations([{'at': '2026-12-14T19:00Z'}])), 1)

    def test_beats_on_time_pass(self):
        self.assertEqual(next_beat_violations([{'at': '2026-12-14T19:00Z', 'next_beat': '2026-12-14T19:15Z'}, {'at': '2026-12-14T19:15Z', 'next_beat': '2026-12-14T19:30Z'}]), [])


class Wipe(unittest.TestCase):
    def test_a_wipe_without_log_and_issue_row_is_flagged(self):
        self.assertEqual(len(wipe_unlogged({'wipes': [{'id': 'w10', 'logged': True}, {'id': 'w11', 'logged': True, 'issue_row': True}]})), 1)


class Escalation(unittest.TestCase):
    def test_a_late_task_without_the_opus_handover_is_flagged(self):
        s = {'now': '2026-12-14T16:00Z', 'tasks': [{'id': 'walk800b', 'due': '2026-12-14T15:45Z', 'reason_recorded': True}]}
        self.assertEqual(len(escalation_missing(s)), 3)

    def test_a_done_pushed_task_or_a_full_handover_passes(self):
        s = {'now': '2026-12-14T16:00Z', 'tasks': [{'id': 'a', 'due': '2026-12-14T15:45Z', 'done': True, 'ls_remote': True},
             {'id': 'b', 'due': '2026-12-14T15:45Z', 'reason_recorded': True, 'closed': True, 'opus_builder': True, 'evidence_attached': True}]}
        self.assertEqual(escalation_missing(s), [])


class Builders(unittest.TestCase):
    def test_a_count_off_target_is_flagged(self):
        self.assertEqual(len(builder_count_violations({'live_builders': 5, 'builder_target': 6})), 1)

    def test_the_target_count_passes(self):
        self.assertEqual(builder_count_violations({'live_builders': 6}), [])


class Features(unittest.TestCase):
    def test_too_few_closed_with_no_reason_is_flagged(self):
        s = {'now': '2026-12-14T16:31Z', 'features_due': '2026-12-14T16:30Z', 'features_closed': 1}
        self.assertEqual(len(features_closed_violations(s)), 1)

    def test_enough_closed_or_a_reason_passes(self):
        s = {'now': '2026-12-14T16:31Z', 'features_due': '2026-12-14T16:30Z', 'features_closed': 2}
        self.assertEqual(features_closed_violations(s), [])
        self.assertEqual(features_closed_violations({**s, 'features_closed': 0, 'reason_recorded': True}), [])


class Gate(unittest.TestCase):
    def test_a_required_gate_not_run_is_flagged(self):
        self.assertEqual(len(gate_unrun({'gates': [{'name': 'opus800', 'required': True}, {'name': 'x', 'required': True, 'run_at': 't'}]})), 1)


class Merges(unittest.TestCase):
    def test_a_clean_done_branch_unmerged_past_due_is_flagged(self):
        s = {'now': '2026-12-14T16:31Z', 'branches': [{'name': 'a', 'done': True, 'ci_clean': True, 'due': '2026-12-14T16:30Z'},
             {'name': 'b', 'done': True, 'ci_clean': True, 'due': '2026-12-14T16:30Z', 'merged': True}]}
        self.assertEqual(len(merge_violations(s)), 2)

    def test_merged_with_ls_remote_or_not_yet_due_passes(self):
        s = {'now': '2026-12-14T16:00Z', 'branches': [{'name': 'a', 'done': True, 'ci_clean': True, 'due': '2026-12-14T16:30Z'},
             {'name': 'b', 'done': True, 'ci_clean': True, 'due': '2026-12-14T15:00Z', 'merged': True, 'ls_remote': 'abc'}]}
        self.assertEqual(merge_violations(s), [])


class Forbidden(unittest.TestCase):
    def test_a_merged_forbidden_sha_and_a_missing_issue_row_are_flagged(self):
        self.assertEqual(len(forbidden_merge_violations({'forbidden': ['4b60'], 'merged': ['4b60']})), 2)

    def test_not_merged_with_an_issue_row_passes(self):
        self.assertEqual(forbidden_merge_violations({'forbidden': ['4b60'], 'merged': ['aaa'], 'issue_rows': ['4b60']}), [])


class LedgerRow(unittest.TestCase):
    def test_a_required_row_that_is_absent_or_not_done_is_flagged(self):
        s = {'required_rows': ['REQ-812', 'REQ-813'], 'ledger_text': '| REQ-812 | a | b | OPEN |\n'}
        self.assertEqual(len(missing_ledger_rows(s)), 2)

    def test_a_done_row_passes(self):
        self.assertEqual(missing_ledger_rows({'required_rows': ['REQ-812'], 'ledger_text': '| REQ-812 | a | b | DONE |\n'}), [])


class Scout(unittest.TestCase):
    def test_a_batch_of_three_lookups_off_scout_is_flagged(self):
        self.assertEqual(len(unscouted_batches({'batches': [{'id': 1, 'lookups': 3, 'agent': 'sonnet'}, {'id': 2, 'lookups': 2, 'agent': 'sonnet'}, {'id': 3, 'lookups': 5, 'agent': 'scout'}]})), 1)


class Refill1252(unittest.TestCase):
    def test_a_beat_that_leaves_fewer_than_fourteen_builders_is_flagged(self):
        code, out = cli({'beat_done': True, 'live_builders': 9, 'builder_target': 9})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1252 9 live builders after the beat, refill target 14', out)

    def test_fourteen_live_builders_pass(self):
        self.assertEqual(cli({'beat_done': True, 'live_builders': 14, 'builder_target': 14})[0], 0)


class Archive1255(unittest.TestCase):
    def test_a_finished_builder_left_unarchived_after_a_beat_is_flagged(self):
        code, out = cli({'beat_done': True, 'builders': [{'id': 'b1', 'state': 'DONE', 'archived': False}, {'id': 'b2', 'state': 'RUNNING'}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1255 builder b1 is DONE and still not archived after the beat', out)

    def test_archived_and_running_builders_pass(self):
        self.assertEqual(cli({'beat_done': True, 'builders': [{'id': 'b1', 'state': 'DONE', 'archived': True}, {'id': 'b2', 'state': 'RUNNING'}]})[0], 0)


class Waiting1256(unittest.TestCase):
    def test_a_walk_waiting_report_not_relayed_to_the_coordinator_is_flagged(self):
        code, out = cli({'coordinator': 'C84', 'waiting_reports': [{'id': 'walk445b', 'kind': 'walk', 'relayed_to': None}, {'id': 'walk527e', 'kind': 'walk', 'relayed_to': 'C84'}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1256 walk445b WAITING report was not relayed to C84', out)
        self.assertNotIn('walk527e', out)

    def test_relayed_reports_pass(self):
        self.assertEqual(cli({'coordinator': 'C84', 'waiting_reports': [{'id': 'walk527e', 'kind': 'walk', 'relayed_to': 'C84'}]})[0], 0)


class Merge1258(unittest.TestCase):
    def test_a_green_branch_left_unmerged_after_a_beat_is_flagged(self):
        code, out = cli({'beat_done': True, 'branches': [{'name': 'fix812d', 'ci_clean': True, 'merged': False}, {'name': 'int6high', 'ci_clean': False}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1258 fix812d is green and was not merged at the beat', out)
        self.assertNotIn('int6high', out)

    def test_merged_and_red_branches_pass(self):
        self.assertEqual(cli({'beat_done': True, 'branches': [{'name': 'a', 'ci_clean': True, 'merged': True}, {'name': 'b', 'ci_clean': False}]})[0], 0)


class Briefs1259(unittest.TestCase):
    def test_fewer_than_fourteen_ready_briefs_after_a_beat_is_flagged(self):
        code, out = cli({'beat_done': True, 'ready_briefs': 6})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1259 6 ready briefs held, target 14', out)

    def test_fourteen_ready_briefs_pass(self):
        self.assertEqual(cli({'beat_done': True, 'ready_briefs': 14})[0], 0)


class Exhausted1261(unittest.TestCase):
    def test_no_briefs_left_with_open_feature_rows_and_no_scout_is_flagged(self):
        code, out = cli({'ready_briefs': 0, 'open_feature_rows': 7})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1261 briefs exhausted with 7 open feature rows and no scout sent to find more', out)

    def test_a_dispatched_scout_passes(self):
        self.assertEqual(cli({'ready_briefs': 0, 'open_feature_rows': 7, 'scout_dispatched': True})[0], 0)


class Rollover1270(unittest.TestCase):
    def test_a_rollover_without_a_received_reply_is_flagged(self):
        code, out = cli({'rollovers': [{'to': 'C85', 'received': False}, {'to': 'C84', 'received': True}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1270 rollover to C85 has no RECEIVED reply', out)
        self.assertNotIn('C84', out)

    def test_a_received_rollover_passes(self):
        self.assertEqual(cli({'rollovers': [{'to': 'C85', 'received': True}]})[0], 0)


class Held1274(unittest.TestCase):
    def test_briefs_held_on_runs_while_below_target_is_flagged(self):
        code, out = cli({'live_builders': 13, 'briefs_held_on_runs': 6})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1274 6 briefs held on runs while 13 builders live, refill target 14', out)

    def test_full_roster_with_held_briefs_passes(self):
        self.assertEqual(cli({'live_builders': 14, 'briefs_held_on_runs': 6})[0], 0)


class Successor1274(unittest.TestCase):
    def test_waiting_report_not_relayed_to_the_successor_is_flagged(self):
        code, out = cli({'successor': 'C85', 'waiting_reports': [{'id': 'fix800e', 'kind': 'fix', 'relayed_to': 'C84'}, {'id': 'fix801', 'kind': 'fix', 'relayed_to': 'C85'}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1274 fix800e WAITING report not relayed to C85', out)
        self.assertNotIn('fix801', out)

    def test_relayed_to_the_successor_passes(self):
        self.assertEqual(cli({'successor': 'C85', 'waiting_reports': [{'id': 'fix800e', 'kind': 'fix', 'relayed_to': 'C85'}]})[0], 0)


class CronBeat1280(unittest.TestCase):
    def test_cron_beat_below_target_with_briefs_and_no_dispatch_is_flagged(self):
        code, out = cli({'cron_beat': True, 'live_builders': 13, 'ready_briefs': 6})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1280 cron beat with 13 live builders and 6 ready briefs dispatched nothing', out)

    def test_a_dispatch_passes(self):
        self.assertEqual(cli({'cron_beat': True, 'live_builders': 13, 'ready_briefs': 6, 'builder_target': 13, 'dispatched_this_beat': 1})[0], 0)


class Governor1282(unittest.TestCase):
    def test_each_governor_clause_is_flagged(self):
        code, out = cli({
            'merge4green': [{'branch': 'lane/a', 'ff_dev': True, 'full_ci': False}, {'branch': 'lane/b', 'ff_dev': True, 'full_ci': True}],
            'beat_times': ['2026-12-15T16:00:00+00:00', '2026-12-15T16:45:00+00:00'],
            'non_admin_403s': [{'path': '/api/x', 'logged': False}, {'path': '/api/y', 'logged': True}],
        })
        self.assertEqual(code, 1)
        self.assertIn('REQ-1282 lane/a fast-forwarded to dev without a full CI run on merge4green', out)
        self.assertIn('REQ-1282 beat gap 2026-12-15T16:00:00+00:00 -> 2026-12-15T16:45:00+00:00 over 30 minutes', out)
        self.assertIn('REQ-1282 non-admin 403 on /api/x not logged', out)
        self.assertNotIn('lane/b', out)
        self.assertNotIn('/api/y', out)

    def test_compliant_state_passes(self):
        self.assertEqual(cli({
            'merge4green': [{'branch': 'lane/b', 'ff_dev': True, 'full_ci': True}],
            'beat_times': ['2026-12-15T16:00:00+00:00', '2026-12-15T16:30:00+00:00'],
            'non_admin_403s': [{'path': '/api/y', 'logged': True}],
        })[0], 0)


class Takeover1288(unittest.TestCase):
    def test_unresolved_idle_builders_and_unanswered_eta_are_flagged(self):
        code, out = cli({'takeover': {'idle_builders': ['b1', 'b2'], 'resolved_builders': ['b1'], 'eta_sent': True, 'eta_reply': None}})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1288 idle builder b2 neither merged nor closed at takeover', out)
        self.assertIn('REQ-1288 governor ETA has no AGREE or counter reply', out)
        self.assertNotIn('builder b1', out)

    def test_resolved_takeover_with_reply_passes(self):
        self.assertEqual(cli({'takeover': {'idle_builders': ['b1'], 'resolved_builders': ['b1'], 'eta_sent': True, 'eta_reply': 'AGREE'}})[0], 0)


class Table0074(unittest.TestCase):
    def test_heartbeat_table_missing_counts_or_eta_is_flagged(self):
        code, out = cli({'heartbeat_tables': [{'at': '16:00', 'features_done': 3, 'features_total': 9, 'bugs_fixed': 2, 'bugs_total': 5, 'eta': None}, {'at': '16:15', 'features_done': 3, 'features_total': 9, 'bugs_fixed': 2, 'bugs_total': 5, 'eta': 'unknown'}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-074 heartbeat 16:00 table lacks eta', out)
        self.assertNotIn('16:15', out)

    def test_complete_table_passes(self):
        self.assertEqual(cli({'heartbeat_tables': [{'at': '16:15', 'features_done': 0, 'features_total': 9, 'bugs_fixed': 0, 'bugs_total': 5, 'eta': 'unknown'}]})[0], 0)


class Idle0106(unittest.TestCase):
    def test_idle_or_waiting_agent_while_rows_are_open_is_flagged(self):
        code, out = cli({'open_rows': 4, 'agents': [{'name': 'lane1', 'status': 'waiting'}, {'name': 'lane2', 'status': 'coding'}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-106 agent lane1 is waiting while 4 rows are open', out)
        self.assertNotIn('lane2', out)

    def test_no_open_rows_passes(self):
        self.assertEqual(cli({'open_rows': 0, 'agents': [{'name': 'lane1', 'status': 'idle'}]})[0], 0)


class Local0937(unittest.TestCase):
    def test_evidence_run_off_serverless_is_flagged(self):
        code, out = cli({'evidence_runs': [{'id': 'K07', 'host': 'mac', 'profile': ''}, {'id': 'K08', 'host': 'serverless', 'profile': 'my-uae'}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-0937 run K07 counts as evidence but ran on mac, not serverless my-*', out)
        self.assertNotIn('K08', out)

    def test_serverless_my_profile_passes(self):
        self.assertEqual(cli({'evidence_runs': [{'id': 'K08', 'host': 'serverless', 'profile': 'my-gcp'}]})[0], 0)


class Ask0972(unittest.TestCase):
    def test_catalog_ask_without_catalog_principal_or_check_is_flagged(self):
        code, out = cli({'catalog_asks': [{'id': 'ask1', 'catalog': '', 'sp_application_id': 'abc', 'principal_checked': False}, {'id': 'ask2', 'catalog': 'c', 'sp_application_id': 'abc', 'principal_checked': True}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-0972 ask ask1 lacks catalog, principal_checked', out)
        self.assertNotIn('ask2', out)

    def test_complete_ask_passes(self):
        self.assertEqual(cli({'catalog_asks': [{'id': 'ask2', 'catalog': 'c', 'sp_application_id': 'abc', 'principal_checked': True}]})[0], 0)


class NotCaused1011(unittest.TestCase):
    def test_merge_on_judged_not_caused_without_dev_ci_proof_or_a_moved_bar_is_flagged(self):
        code, out = cli({'merge_decisions': [
            {'branch': 'lane/a', 'reason': 'judged not caused'},
            {'branch': 'lane/b', 'reason': 'judged not caused', 'dev_ci_run_id': '77', 'failing_line': 'test_x:12'},
            {'branch': 'lane/c', 'reason': 'green', 'bar_ms': 4000}]})
        self.assertEqual(code, 1)
        self.assertIn("REQ-1011 lane/a merged on 'judged not caused' without a dev CI run id and failing line", out)
        self.assertIn('REQ-1011 lane/c moved the 3000 ms bar to 4000', out)
        self.assertNotIn('lane/b', out)

    def test_quoted_dev_ci_failure_and_unmoved_bar_pass(self):
        self.assertEqual(cli({'merge_decisions': [{'branch': 'lane/b', 'reason': 'judged not caused', 'dev_ci_run_id': '77', 'failing_line': 'test_x:12', 'bar_ms': 3000}]})[0], 0)


class AlreadyFixed1141(unittest.TestCase):
    def test_no_code_change_report_without_a_sha_on_dev_is_flagged(self):
        code, out = cli({'no_change_reports': [{'id': 'fixinstsetup1', 'sha': 'c9f1706a9', 'sha_on_dev': False}, {'id': 'fixb', 'sha_on_dev': False}, {'id': 'fixc', 'sha': 'abc1234', 'sha_on_dev': True}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1141 fixinstsetup1 reports no code change needed but c9f1706a9 is not on origin/dev', out)
        self.assertIn('REQ-1141 fixb reports no code change needed but no sha is not on origin/dev', out)
        self.assertNotIn('fixc', out)

    def test_sha_on_dev_passes(self):
        self.assertEqual(cli({'no_change_reports': [{'id': 'fixc', 'sha': 'abc1234', 'sha_on_dev': True}]})[0], 0)


class DoneReport1304(unittest.TestCase):
    def test_done_walk_report_without_screenshot_or_result_is_flagged(self):
        code, out = cli({'done_reports': [{'id': 'walk616h', 'req': 'REQ-616', 'screenshot': '', 'result': 'PASS'}, {'id': 'walk617h', 'req': 'REQ-617', 'screenshot': 's.png', 'result': 'PASS'}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1304 walk616h reports DONE for REQ-616 with no screenshot', out)
        self.assertNotIn('walk617h', out)

    def test_report_with_evidence_passes(self):
        self.assertEqual(cli({'done_reports': [{'id': 'walk617h', 'req': 'REQ-617', 'screenshot': 's.png', 'result': 'PASS'}]})[0], 0)


class Followups(unittest.TestCase):
    def test_1141_unflagged_sha_is_checked_against_origin_dev(self):
        import subprocess
        d = tempfile.mkdtemp()
        g = lambda *a: subprocess.run(['git', '-C', d, '-c', 'user.name=t', '-c', 'user.email=t@t', *a], check=True, capture_output=True, text=True).stdout.strip()
        g('init', '-q')
        g('commit', '-q', '--allow-empty', '-m', 'a')
        sha = g('rev-parse', 'HEAD')
        g('update-ref', 'refs/remotes/origin/dev', sha)
        g('commit', '-q', '--allow-empty', '-m', 'b')
        local = g('rev-parse', 'HEAD')
        self.assertEqual(cli({'no_change_reports': [{'id': 'ok', 'sha': sha, 'repo': d}]})[0], 0)
        code, out = cli({'no_change_reports': [{'id': 'bad', 'sha': local, 'repo': d}]})
        self.assertEqual(code, 1)
        self.assertIn('REQ-1141 bad', out)

    def test_0972_ask_not_reported_in_next_beat_is_flagged(self):
        ask = {'id': 'ask1', 'catalog': 'c', 'sp_application_id': 'x', 'principal_checked': True}
        self.assertEqual(cli({'catalog_asks': [ask]})[0], 0)
        code, out = cli({'catalog_asks': [{**ask, 'reported_next_beat': False}]})
        self.assertEqual(code, 1)
        self.assertIn('next-beat report', out)
