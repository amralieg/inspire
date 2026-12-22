import argparse
import json
import re
import sys
from datetime import datetime, timedelta


def heartbeat_gaps(stamps, max_gap_minutes=15):
    times = sorted(datetime.fromisoformat(s.strip().replace('Z', '+00:00')) for s in stamps if s.strip())
    limit = timedelta(minutes=max_gap_minutes)
    return [(a.isoformat(), b.isoformat()) for a, b in zip(times, times[1:]) if b - a > limit]


CLOSED_STATES = {'DONE', 'OUT', 'SUPERSEDED'}


def rc_cut_blockers(ledger_text, scope='RC2'):
    rows = []
    for line in ledger_text.splitlines():
        cells = [c.strip() for c in line.split('|')]
        if len(cells) > 8 and re.fullmatch(r'REQ-[\w-]+', cells[1]) and cells[4] not in CLOSED_STATES and scope in cells[8:]:
            rows.append(cells[1])
    return rows


ACTIONABLE = {'DONE', 'BLOCKED', 'STALLED'}


def selfwake_violations(beats):
    out = []
    for beat in beats:
        if beat.get('paused'):
            out.append(f"{beat.get('at')} the sweep paused")
        for b in beat.get('builders', []):
            if str(b.get('state', '')).upper() in ACTIONABLE and not b.get('acted'):
                out.append(f"{beat.get('at')} builder {b.get('id')} is {b.get('state')} and was not acted on")
    return out


def burn_violations(beats):
    return [f"{b.get('at')} spawned {b.get('spawned')} builder(s) at burn {b.get('burn_per_hour')}/h, ceiling {b.get('ceiling')}/h"
            for b in beats if b.get('spawned', 0) > 0 and b.get('burn_per_hour', 0) >= b.get('ceiling', float('inf'))]


def devbase_violations(beats):
    return [f"{b.get('at')} compare {c.get('id')} scored against {c.get('devbase')}, quoted devbase {b.get('devbase_quoted')}"
            for b in beats for c in b.get('compares', []) if c.get('devbase') != b.get('devbase_quoted')]


def next_beat_violations(beats):
    out = []
    ordered = sorted(beats, key=lambda b: b['at'])
    for a, b in zip(ordered, ordered[1:]):
        if not a.get('next_beat'):
            out.append(f"{a['at']} named no next beat")
        elif b['at'] > a['next_beat']:
            out.append(f"{a['at']} promised a beat by {a['next_beat']}, next came {b['at']}")
    if ordered and not ordered[-1].get('next_beat'):
        out.append(f"{ordered[-1]['at']} named no next beat")
    return out


def load_state(path):
    with open(path) as f:
        return json.load(f)


def wipe_unlogged(state):
    return [f"wipe {w.get('id')} lacks a log line or an issue row" for w in state.get('wipes', []) if not (w.get('logged') and w.get('issue_row'))]


def escalation_missing(state):
    now = state.get('now', '')
    out = []
    for t in state.get('tasks', []):
        if t.get('due', '') < now and not (t.get('done') and t.get('ls_remote')):
            for need in ('reason_recorded', 'closed', 'opus_builder', 'evidence_attached'):
                if not t.get(need):
                    out.append(f"{t.get('id')} past {t.get('due')} without {need}")
    return out


def builder_count_violations(state):
    live, target = state.get('live_builders'), state.get('builder_target', 6)
    return [] if live == target else [f"{live} live builders, target {target}"]


def features_closed_violations(state):
    need = state.get('features_required', 2)
    if state.get('now', '') < state.get('features_due', '') or state.get('features_closed', 0) >= need or state.get('reason_recorded'):
        return []
    return [f"{state.get('features_closed', 0)} of {need} features closed by {state.get('features_due')}, no reason recorded"]


def gate_unrun(state):
    return [f"gate {g.get('name')} was not run" for g in state.get('gates', []) if g.get('required') and not g.get('run_at')]


def merge_violations(state):
    now = state.get('now', '')
    return [f"{b.get('name')} is DONE with clean CI, due {b.get('due')}, and not merged with an ls-remote SHA"
            for b in state.get('branches', [])
            if b.get('done') and b.get('ci_clean') and b.get('due', '') < now and not (b.get('merged') and b.get('ls_remote'))]


def forbidden_merge_violations(state):
    bad = set(state.get('forbidden', []))
    out = [f"{sha} was merged and must not be" for sha in state.get('merged', []) if sha in bad]
    out += [f"{sha} has no issue row" for sha in bad if sha not in state.get('issue_rows', [])]
    return out


def missing_ledger_rows(state):
    text = state.get('ledger_text', '')
    return [f"{r} has no DONE row in the ledger" for r in state.get('required_rows', []) if not re.search(r'^\| ' + re.escape(r) + r' \|.*\| DONE \|', text, re.M)]


def unscouted_batches(state):
    return [f"batch {c.get('id')} of {c.get('lookups')} lookups ran on {c.get('agent')}" for c in state.get('batches', [])
            if c.get('lookups', 0) >= 3 and c.get('agent') != 'scout']


def refill_gap_violations(state):
    live, target = state.get('live_builders', 0), state.get('refill_target', 14)
    return [f"{live} live builders after the beat, refill target {target}"] if state.get('beat_done') and live < target else []


def unarchived_done_builders(state):
    return [f"builder {b.get('id')} is {b.get('state')} and still not archived after the beat" for b in state.get('builders', [])
            if state.get('beat_done') and b.get('state') in ('DONE', 'BLOCKED', 'IDLE') and not b.get('archived')]


def unrelayed_waiting_reports(state):
    return [f"{r.get('id')} WAITING report was not relayed to {state.get('coordinator', 'the coordinator')}" for r in state.get('waiting_reports', [])
            if r.get('kind') == 'walk' and r.get('relayed_to') != state.get('coordinator')]


def green_unmerged_at_beat(state):
    return [f"{b.get('name')} is green and was not merged at the beat" for b in state.get('branches', [])
            if state.get('beat_done') and b.get('ci_clean') and not b.get('merged')]


def ready_brief_gap(state):
    have, need = state.get('ready_briefs', 0), state.get('ready_briefs_target', 14)
    return [f"{have} ready briefs held, target {need}"] if state.get('beat_done') and have < need else []


def exhausted_briefs_unscouted(state):
    if state.get('ready_briefs', 1) == 0 and state.get('open_feature_rows', 0) > 0 and not state.get('scout_dispatched'):
        return [f"briefs exhausted with {state.get('open_feature_rows')} open feature rows and no scout sent to find more"]
    return []


def rollover_unreceived(state):
    return [f"rollover to {r.get('to')} has no RECEIVED reply" for r in state.get('rollovers', []) if not r.get('received')]


def briefs_held_while_short(state):
    held = state.get('briefs_held_on_runs', 0)
    if held > 0 and state.get('live_builders', 14) < state.get('refill_target', 14):
        return [f"{held} briefs held on runs while {state.get('live_builders')} builders live, refill target {state.get('refill_target', 14)}"]
    return []


def waiting_not_relayed_to_successor(state):
    successor = state.get('successor')
    if not successor:
        return []
    return [f"{r.get('id')} WAITING report not relayed to {successor}" for r in state.get('waiting_reports', []) if r.get('relayed_to') != successor]


def beat_without_dispatch(state):
    if state.get('cron_beat') and state.get('live_builders', 14) < state.get('refill_target', 14) and state.get('ready_briefs', 0) > 0 and not state.get('dispatched_this_beat'):
        return [f"cron beat with {state.get('live_builders')} live builders and {state.get('ready_briefs')} ready briefs dispatched nothing"]
    return []


def governor_07_violations(state):
    bad = []
    for b in state.get('merge4green', []):
        if b.get('ff_dev') and not b.get('full_ci'):
            bad.append(f"{b.get('branch')} fast-forwarded to dev without a full CI run on merge4green")
    stamps = [datetime.fromisoformat(t) for t in state.get('beat_times', [])]
    for a, b in zip(stamps, stamps[1:]):
        if (b - a).total_seconds() > 1800:
            bad.append(f"beat gap {a.isoformat()} -> {b.isoformat()} over 30 minutes")
    for e in state.get('non_admin_403s', []):
        if not e.get('logged'):
            bad.append(f"non-admin 403 on {e.get('path')} not logged")
    return bad


def takeover_violations(state):
    t = state.get('takeover')
    if not t:
        return []
    bad = [f"idle builder {b} neither merged nor closed at takeover" for b in t.get('idle_builders', []) if b not in t.get('resolved_builders', [])]
    if t.get('eta_sent') and not t.get('eta_reply'):
        bad.append('governor ETA has no AGREE or counter reply')
    return bad


def heartbeat_table_violations(state):
    need = ('features_done', 'features_total', 'bugs_fixed', 'bugs_total', 'eta')
    return [f"heartbeat {h.get('at')} table lacks {', '.join(m)}" for h in state.get('heartbeat_tables', []) if (m := [k for k in need if h.get(k) in (None, '')])]


def idle_agents_with_work(state):
    if state.get('open_rows', 0) <= 0:
        return []
    return [f"agent {a.get('name')} is {a.get('status')} while {state.get('open_rows')} rows are open" for a in state.get('agents', []) if a.get('status') in ('idle', 'waiting')]


def local_evidence_runs(state):
    return [f"run {r.get('id')} counts as evidence but ran on {r.get('host')}, not serverless my-*" for r in state.get('evidence_runs', []) if not (r.get('host') == 'serverless' and str(r.get('profile', '')).startswith('my-'))]


def ask_missing_principal(state):
    return [f"ask {a.get('id')} lacks {', '.join(m)}" for a in state.get('catalog_asks', []) if (m := [k for k in ('catalog', 'sp_application_id', 'principal_checked') if not a.get(k)] + (['next-beat report'] if a.get('reported_next_beat') is False else []))]


def not_caused_merge_violations(state):
    bad = []
    for m in state.get('merge_decisions', []):
        if m.get('reason') == 'judged not caused' and not (m.get('dev_ci_run_id') and m.get('failing_line')):
            bad.append(f"{m.get('branch')} merged on 'judged not caused' without a dev CI run id and failing line")
        if m.get('bar_ms') is not None and m.get('bar_ms') != 3000:
            bad.append(f"{m.get('branch')} moved the 3000 ms bar to {m.get('bar_ms')}")
    return bad


def sha_on_origin_dev(sha, repo=None):
    import subprocess
    return subprocess.run(['git', '-C', repo or '.', 'merge-base', '--is-ancestor', sha, 'origin/dev'], capture_output=True).returncode == 0


def unproven_already_fixed(state):
    return [f"{r.get('id')} reports no code change needed but {r.get('sha') or 'no sha'} is not on origin/dev" for r in state.get('no_change_reports', []) if not (r.get('sha') and (r['sha_on_dev'] if r.get('sha_on_dev') is not None else sha_on_origin_dev(r['sha'], r.get('repo'))))]


def done_reports_unproven(state):
    return [f"{r.get('id')} reports DONE for {r.get('req')} with no {', '.join(m)}" for r in state.get('done_reports', []) if (m := [k for k in ('screenshot', 'result') if not r.get(k)])]


def load_beats(path):
    with open(path) as f:
        return [json.loads(line) for line in f if line.strip()]


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--heartbeats')
    ap.add_argument('--max-gap-min', type=int, default=15)
    ap.add_argument('--ledger')
    ap.add_argument('--beats')
    ap.add_argument('--state')
    ap.add_argument('--scope', default='RC2')
    args = ap.parse_args(argv)
    bad = []
    if args.heartbeats:
        with open(args.heartbeats) as f:
            bad += [f'REQ-134 heartbeat gap {a} -> {b}' for a, b in heartbeat_gaps(f.read().splitlines(), args.max_gap_min)]
    if args.ledger:
        with open(args.ledger) as f:
            bad += [f'REQ-151 {r} is in scope {args.scope} and not closed at the RC cut' for r in rc_cut_blockers(f.read(), args.scope)]
    if args.beats:
        bad += [f'SELFWAKE {v}' for v in selfwake_violations(load_beats(args.beats))]
    if args.beats:
        bad += [f'REQ-1046 {v}' for v in burn_violations(load_beats(args.beats))]
    if args.beats:
        bad += [f'REQ-1051 {v}' for v in devbase_violations(load_beats(args.beats))]
    if args.beats:
        bad += [f'REQ-1055 {v}' for v in next_beat_violations(load_beats(args.beats))]
    if args.state:
        bad += [f'REQ-0986 {v}' for v in wipe_unlogged(load_state(args.state))]
    if args.state:
        bad += [f'REQ-0991 REQ-1000 {v}' for v in escalation_missing(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1001 {v}' for v in builder_count_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1002 {v}' for v in features_closed_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1005 {v}' for v in gate_unrun(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1006 REQ-1012 REQ-1034 {v}' for v in merge_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1007 {v}' for v in forbidden_merge_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1019 {v}' for v in missing_ledger_rows(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1021 {v}' for v in unscouted_batches(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1252 {v}' for v in refill_gap_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1255 {v}' for v in unarchived_done_builders(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1256 {v}' for v in unrelayed_waiting_reports(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1258 {v}' for v in green_unmerged_at_beat(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1259 {v}' for v in ready_brief_gap(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1261 {v}' for v in exhausted_briefs_unscouted(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1270 {v}' for v in rollover_unreceived(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1274 {v}' for v in briefs_held_while_short(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1274 {v}' for v in waiting_not_relayed_to_successor(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1280 {v}' for v in beat_without_dispatch(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1282 {v}' for v in governor_07_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1288 {v}' for v in takeover_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-074 {v}' for v in heartbeat_table_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-106 {v}' for v in idle_agents_with_work(load_state(args.state))]
    if args.state:
        bad += [f'REQ-0937 {v}' for v in local_evidence_runs(load_state(args.state))]
    if args.state:
        bad += [f'REQ-0972 {v}' for v in ask_missing_principal(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1011 {v}' for v in not_caused_merge_violations(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1141 {v}' for v in unproven_already_fixed(load_state(args.state))]
    if args.state:
        bad += [f'REQ-1304 {v}' for v in done_reports_unproven(load_state(args.state))]
    for line in bad:
        print(line)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
