// REQ-1469 / REQ-1470 live row, no App built (an App is never created on a full workspace). Against an installed App and a finished discovery session:
// submits one use case with outputs.app false, waits at most --max-min for the version to finish, then asserts the readiness, preview and merge runs of that version
// all end SUCCESS and none stops with "no step reads params" (REQ-1469) or InspireOutcomeMissing / VALUE_AT_STAKE_FORMULA (REQ-1470). Cleans up with an uninstall of the version.
// Usage (submit_walk.py): walk1469.mjs wk53r5 -- --session ID --uc AI045UC005 --database cat.schema --warehouse ID [--max-min 4] [--read-only: no submit, only read status] [--keep: no uninstall]
import { args, results, APP } from './walklib.mjs';
import { currentToken } from './walkToken.mjs';
import { createGuard, guarded, appUninstaller } from './submitGuard.mjs';
import { runStatesOf, UNINSTALL_PATH, uninstallFailure, waitingDetail, noVersion, noVersionDetail, statusRefused } from './walk1469States.mjs';

const a = args();
const out = a.out;
const MAX_MS = (Number(a['max-min']) || 4) * 60000;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();
async function api(method, path, body) {
  const r = await fetch(APP + path, { method, headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, ok: r.ok, json, text };
}
const dbq = () => q({ session_id: a.session, inspire_database: a.database, warehouse_id: a.warehouse, use_case_id: a.uc });
const spec = (extra = {}) => ({ use_case_id: a.uc, use_case_name: 'Row 1469 check', vibes: 'Show the top accounts by risk', config: { warehouse_id: a.warehouse }, outputs: { app: false, dashboard: false, genie_space: false, ...extra } });
const BAD = [['no step reads params', 'REQ-1469'], ['InspireOutcomeMissing', 'REQ-1470'], ['VALUE_AT_STAKE_FORMULA', 'REQ-1470'], ['UNRESOLVED_COLUMN', 'REQ-1469'], ['INSUFFICIENT_PERMISSIONS', 'REQ-1469']];
const res = results(out, { walk: 'walk1469', session: a.session, uc: a.uc });
const row = (id, title, failures, detail) => { const r = { id, title, rag: failures.length ? 'FAIL' : 'PASS', failures, detail }; res.rows.push(r); note(`${r.rag} ${id} ${failures.join(' | ')} ${detail || ''}`); };
const statusOf = async () => { const r = await api('GET', `/api/inspire/implement/status?${dbq()}`); return { r, st: String(r.json.status || (r.json.latest || {}).status || '').toLowerCase() }; };
const DONE = /^(ready|ready_with_warnings|failed|uninstalled)/;

// REQ-1534: a failed row, a crash, a timeout or SIGTERM/SIGINT still uninstalls the version this walk submitted (--keep is the user's choice to keep it).
const target = { session_id: a.session, inspire_database: a.database, warehouse_id: a.warehouse, use_case_id: a.uc };
const guard = createGuard({ uninstall: appUninstaller(api) }).install();
const code = await guarded(guard, async () => {
let finished = null;
let readOnly = Boolean(a['read-only']);
if (readOnly) { const first = await statusOf(); if (statusRefused(first.r)) { row('R00_refused', 'the session is readable by the walk', [`status ${first.r.status} ${first.r.text.slice(0, 300)}`], noVersionDetail(first.r)); res.save(); return 1; } if (noVersion(first.r)) { row('R00_noversion', 'a version exists to read', [], noVersionDetail(first.r)); readOnly = false; } }
if (!readOnly) {
  const s = await api('POST', `/api/inspire/implement/submit?${dbq()}`, { spec: spec() });
  if (!a.keep) guard.noteAnswer(target, s);  // a refused submit (403, 409) built nothing of this walk's: never uninstalled
  row('R00_submit', 'implement/submit without an App is accepted', s.ok ? [] : [`submit ${s.status} ${s.text.slice(0, 300)}`], `status ${s.status}`);
  if (!s.ok) { res.save(); return 1; }
}
const t0 = Date.now();
for (;;) { const s = await statusOf(); if (DONE.test(s.st)) { finished = s; break; } if (Date.now() - t0 > MAX_MS) break; await sleep(10000); }
if (!finished) { const last = await statusOf(); row('R01_finish', 'the version finishes inside the wait', ['still running at the wait limit: read again with --read-only'], waitingDetail(last.r.json)); res.rows[res.rows.length - 1].rag = 'WAITING'; res.save(); if (!a.keep && !readOnly) guard.handoff(target); note('the version is still building: handed off in the ledger for the --read-only follow-up, which uninstalls it'); return 2; }
const body = JSON.stringify(finished.r.json);
const live = await api('GET', `/api/inspire/implement/live?${dbq()}`);
const all = body + live.text;
const states = runStatesOf(finished.r.json);
row('R01_status', 'REQ-1469 readiness and preview finish: the version is built and every run is SUCCESS', [
  ...(/^ready/.test(finished.st) ? [] : [`version status ${finished.st}`]),
  ...(states.length ? [] : ['the status body lists no run with a state']),
  ...states.filter((s) => !/SUCCESS/.test(s)).map((s) => `run ${s}`),
  ...BAD.filter(([m, r]) => r === 'REQ-1469' && all.includes(m)).map(([m]) => `output contains "${m}"`)], `status ${finished.st}, runs ${states.length} ${[...new Set(states)].join(',')}, message ${String((finished.r.json.latest || {}).status_message || '').slice(0, 300)}, steps ${(finished.r.json.steps || []).length}`);
row('R02_anomaly', 'REQ-1470 the notebook defines VALUE_AT_STAKE_FORMULA: no InspireOutcomeMissing', BAD.filter(([m, r]) => r === 'REQ-1470' && all.includes(m)).map(([m]) => `output contains "${m}"`), '');
// REQ-1534: a --read-only run uninstalls only a version a WAITING run handed off (ledger); any other version is another run's and stays.
const mayUninstall = !readOnly || guard.owns(target);
if (!a.keep && /^ready/.test(finished.st) && !mayUninstall) { row('R03_cleanup', 'D-33 the version is uninstalled', [], 'NOT-RUN: --read-only on a version this walk did not build'); res.rows[res.rows.length - 1].rag = 'NOT-RUN'; }
if (!a.keep && /^ready/.test(finished.st) && mayUninstall) {
  const u = await api('POST', `${UNINSTALL_PATH}?${dbq()}`, {});
  let s = null; const t1 = Date.now();
  while (u.ok && Date.now() - t1 < 180000) { s = await statusOf(); if (/uninstalled|failed/.test(s.st)) break; await sleep(10000); }
  if (u.ok && s && /uninstalled/.test(s.st)) { guard.done(target); guard.release(target); }
  row('R03_cleanup', 'D-33 the version is uninstalled', u.ok && s && /uninstalled/.test(s.st) ? [] : uninstallFailure(u, s ? s.st : ''), '');
}
res.save();
return res.rows.every((r) => r.rag === 'PASS' || r.rag === 'NOT-RUN') ? 0 : 1;
});
process.exit(guard.exitCode(code));
