// Offline test (no Databricks, no browser): node runs_helpers_test.mjs. Exit 1 on any failure.
import { readDeleteDialog, closeDeleteDialog, splitRunning } from './runs_helpers.mjs';
let fail = 0; const ok = (c, m) => { console.log(`${c ? 'PASS' : 'FAIL'} ${m}`); if (!c) fail = 1; };
// fake dialog whose text turns from the loading note to the asset list after `ms`
const fakeDlg = (ms) => { const t0 = Date.now(); return { innerText: async () => (Date.now() - t0 < ms ? 'Assets NOT removed: Reading its assets... Keep it Delete run' : 'Assets NOT removed: It made no apps, dashboards or Genie spaces. Keep it Delete run') }; };
const t1 = await readDeleteDialog(fakeDlg(600), { timeout: 5000, step: 50 });
ok(/no apps/.test(t1) && !/Reading its assets/.test(t1), 'RUN-2 read waits for the assets note to disappear');
const t2 = await readDeleteDialog(fakeDlg(60000), { timeout: 300, step: 50 });
ok(/Reading its assets/.test(t2), 'RUN-2 read gives up after the timeout (assertion then reports it)');
// fake page with an open dialog: closes through Keep it; leaves nothing open
const mkPage = (open) => { const s = { open, clicked: 0, esc: 0 }; const dlg = { isVisible: async () => s.open, waitFor: async () => {}, getByRole: () => ({ count: async () => 1, first() { return { click: async () => { s.clicked++; s.open = false; } }; } }) }; dlg.filter = () => dlg; return { s, locator: () => ({ filter: () => ({ first: () => dlg }) }), keyboard: { press: async () => { s.esc++; s.open = false; } } }; };
const p1 = mkPage(true); const c1 = await closeDeleteDialog(p1);
ok(c1 && p1.s.clicked === 1 && !p1.s.open, 'RUN-3 cascade: an open delete dialog is closed with Keep it');
const p2 = mkPage(false); ok(!(await closeDeleteDialog(p2)) && p2.s.clicked === 0, 'no dialog open: nothing clicked');
const s = splitRunning(['a', 'b', 'x1', 'x2', 'x3'], ['a', 'b']);
ok(s.total === 5 && s.own === 2 && s.other === 3 && s.ownKnown, 'RUN-4 splits own fixtures from other sessions\' Running rows');
ok(!splitRunning(['x'], []).ownKnown, 'RUN-4 without own ids says so');
// the walk itself must use the helpers (not a copy of the old inline reads)
import { readFileSync } from 'node:fs';
const W = readFileSync(process.argv[2] || new URL('./runs_walk.mjs', import.meta.url), 'utf8');
ok(/readDeleteDialog\(dlg\)/.test(W) && /finally \{ await closeDeleteDialog\(page\)/.test(W) && /splitRunning\(/.test(W), 'runs_walk.mjs uses the three helpers (RUN-2 wait, RUN-3 finally-close, RUN-4 own split)');
// b265: an archived --run fixture is restored through the endpoint, even when the walk threw after Archive
import { restoreRun } from './runs_helpers.mjs';
const calls = []; const req = { post: async (u, o) => { calls.push([u, o.data.planId]); return { status: () => 200 }; } };
ok((await restoreRun(req, 'http://a', { inspire_database: 'd', warehouse_id: 'w' }, 'P1')) === 200 && calls[0][0].endsWith('/runplans/restore') && calls[0][1] === 'P1', 'b265 restoreRun posts runplans/restore for the planId');
ok(/error/.test(await restoreRun({ post: async () => { throw new Error('x'); } }, 'http://a', {}, 'P1')), 'b265 restoreRun never throws');
ok(/finally \{ if \(archivedNow[^}]*restoreRun\(/.test(W), 'b265 runs_walk.mjs restores the archived fixture in a finally block');
// b271: poll helpers (RUN-1 and RUN-2 share one), archived fixture for RUN-1, RUN-3 FIXTURE-ERROR, RUN-4 request wait
import { pollUntil, archiveRun } from './runs_helpers.mjs';
let n = 0; const t0 = Date.now();
ok(await pollUntil(async () => ++n >= 4, { timeout: 5000, step: 20 }) && n === 4, 'b271 pollUntil keeps looking until the condition holds');
ok(!(await pollUntil(async () => false, { timeout: 150, step: 20 })) && Date.now() - t0 < 2000, 'b271 pollUntil gives up after the timeout');
const ac = []; ok((await archiveRun({ post: async (u, o) => { ac.push([u, o.data.planId]); return { status: () => 200 }; } }, 'http://a', { inspire_database: 'd', warehouse_id: 'w' }, 'P2')) === 200 && ac[0][0].endsWith('/runplans/archive') && ac[0][1] === 'P2', 'b271 archiveRun posts runplans/archive');
ok(/pollUntil\(async \(\) => !\(await has\(page, '\[data-run-section=archived\]/.test(W) && /pollUntil\(async \(\) => !\(await has\(page, `\[data-run-row="\$\{id\}"\]`\)\)/.test(W), 'b271 RUN-1 and RUN-2 both poll for archived rows to drop (same helper)');
ok(/archiveRun\(/.test(W) && /restoreRun\(page\.request, APP, ctx\.q, a\.run\)/.test(W.split('async RUN2')[0]), 'b271 RUN-1 archives its own fixture and restores it in its finally');
ok(/RUN-3 reads the pane only after the saved-cost fetch landed/.test(W) && /RUN3\(ctx\)[\s\S]*?await ensurePaneClosed\(page\);\s*const opener = await openFinishedPane/.test(W) && /pollUntil\(async \(\) => polls\.length >= 3/.test(W), 'b271 RUN-3 closes the pane first and waits for the saved cost (b273), RUN-4 waits for requests with the helper');
// b316: the --run fixture is restored at walk level, whatever throws (before or after RUN-2), and RUN-2 closes its pane before un-checking Show archived
import { withRestore } from './runs_helpers.mjs';
{
  const rc = []; const rq = { post: async (u, o) => { rc.push([u, o.data.planId]); return { status: () => 200 }; } };
  let thrown = null;
  try { await withRestore(async () => { throw new Error('walk threw before RUN-2 restore'); }, rq, 'http://a', () => ({ inspire_database: 'd', warehouse_id: 'w' }), 'P3'); } catch (e) { thrown = e; }
  ok(thrown && rc.length === 1 && rc[0][0].endsWith('/runplans/restore') && rc[0][1] === 'P3', 'b316 withRestore restores the fixture when the walk throws, and rethrows');
  const rc2 = rc.length; await withRestore(async () => 1, rq, 'http://a', () => null, 'P3');
  ok(rc.length === rc2 + 1, 'b316 withRestore restores on a clean walk too, and never throws on a missing query (no q)');
  const rc3 = rc.length; await withRestore(async () => 1, rq, 'http://a', () => ({}), null);
  ok(rc.length === rc3, 'b316 withRestore does nothing without --run');
}
ok(/await withRestore\(/.test(W) && /ensurePaneClosed\(page\);[^\n]*\s*await showArchived\(page\)\.uncheck\(\);\s*expect\(await pollUntil\(\(\) => has\(page, `\[data-run-row="\$\{id\}"\]`\)\)/.test(W), 'b316 runs_walk.mjs wraps the cells in withRestore and RUN-2 closes the pane before un-checking Show archived');
ok(/archiveStatus/.test(W) && /pollUntil\(async \(\) => \{[^}]*data-run-row="\$\{a\.run\}"/.test(W), 'b316 RUN-1 records the archive status and waits for the fixture row to leave the default view');

// k2 RUN-4 replay of walk 2 (job run 253993665889892), first cell: polls at +5 s and +10 s gaps, not about 5 s
import { pollGapsOk } from './runs_helpers.mjs';
ok(pollGapsOk([5, 10]), 'k2 RUN-4 replay: gaps 5,10 (one skipped tick on the first cell) are accepted');
ok(pollGapsOk([5.1, 5, 5]), 'k2 RUN-4: steady 5 s cadence accepted');
ok(!pollGapsOk([10, 10]), 'k2 RUN-4: no gap near 5 s (cadence not shown) rejected');
ok(!pollGapsOk([5, 15]), 'k2 RUN-4: a gap of 15 s (three ticks lost) rejected');
ok(!pollGapsOk([5, 1]), 'k2 RUN-4: a gap of 1 s (polling too fast) rejected');
ok(!pollGapsOk([5]), 'k2 RUN-4: one gap proves nothing: need at least two');
ok(/pollGapsOk\(gaps\)/.test(W), 'k2 RUN-4 runs_walk.mjs judges the gaps with pollGapsOk');

// k3 (RUN-2): delete-confirm needs a throwaway run the walk made itself; the fixture supplies it, the walk uses it without --delete-run
const H = await import('./runs_helpers.mjs');
{
  const fx = { biz: 'c54k3', rows: [{ plan: 'R1', status: 'Running' }, { plan: 'E1', status: 'Enqueued' }, { plan: 'F1', status: 'Cancelled' }, { plan: 'F2', status: 'Failed' }] };
  ok(typeof H.pickThrowaway === 'function' && H.pickThrowaway(fx, { run: 'F1' }) === 'F2', 'k3 pickThrowaway takes a finished fixture run that is not --run');
  ok(typeof H.pickThrowaway === 'function' && H.pickThrowaway({ rows: [{ plan: 'R1', status: 'Running' }] }, {}) === null && H.pickThrowaway(null, {}) === null, 'k3 pickThrowaway never picks a Running/Enqueued run, and returns null with no fixture');
  ok(typeof H.pickThrowaway === 'function' && H.pickThrowaway(fx, { run: 'F1', explicit: 'X9' }) === 'X9', 'k3 an explicit --delete-run wins');
}
ok(/pickThrowaway\(/.test(W) && /DELETE_RUN/.test(W) && /--fixture/.test(W), 'k3 runs_walk.mjs resolves DELETE_RUN from the --fixture file');
ok(/DELETE_RUN/.test(W) && !/a\['delete-run'\] === id/.test(W), 'k3 delete-confirm runs on the throwaway, not only when it equals --run');
ok(/in the first cell \(they change state\)', rag: laterCellRag\(\{ deleteRun: DELETE_RUN/.test(W), 'k3 later cells are PASS (not AMBER) once a throwaway exists');
// gateopus (REQ-668): a consumed throwaway (archive 404) is FIXTURE-ERROR naming the status, not a product FAIL; 200 and 409 go on to the Archived check
{
  const H2 = await import('./runs_helpers.mjs');
  const v = typeof H2.throwawayVerdict === 'function' ? H2.throwawayVerdict(404, 'T1') : { rag: 'missing' };
  ok(v && v.rag === 'FIXTURE-ERROR' && /404/.test(v.note) && /T1/.test(v.note), 'gateopus RUN-2 throwaway archive 404 is FIXTURE-ERROR naming the status');
  ok(typeof H2.throwawayVerdict === 'function' && H2.throwawayVerdict(200, 'T1') === null && H2.throwawayVerdict(409, 'T1') === null, 'gateopus RUN-2 throwaway archive 200/409 goes on to the Archived check');
  ok(/throwawayVerdict\(await archiveRun\(page\.request, APP, ctx\.q, tid\), tid\)/.test(W), 'gateopus runs_walk.mjs judges the throwaway archive status');
}
{ // REQ-668 gaterc: the throwaway is a really launched run (job submitted, so recordLaunch runs), then cancelled; only its unique id is recorded and deleted
  const H3 = await import('./runs_helpers.mjs'); const calls = [];
  const mk = (run) => ({ get: async () => ({ json: async () => ({ notebookPath: '/nb' }) }), post: async (u, o) => { calls.push([u.replace(/.*runplans/, ''), o.data]); const sess = '17650001'; return { status: () => 200, json: async () => ({ session_id: sess, runs: [{ plan_id: `${sess}-throwaway`, ...run }] }) }; } });
  const t = typeof H3.createThrowaway === 'function' ? await H3.createThrowaway(mk({ status: 'running', job_run_id: 42 }), 'A', { inspire_database: 'c.s', warehouse_id: 'w' }) : { id: null };
  const L = calls[0]?.[1] || {};
  ok(t.id === '17650001-throwaway' && calls[0]?.[0] === '/launch' && L.runs?.[0]?.selected === true && L.notebook_path === '/nb' && L.params?.['15_operation'] === 'Discover Use Cases' && L.params?.['01_uc_metadata'] && calls[1]?.[0] === '/cancel' && calls[1][1].planId === t.id && /job 42/.test(t.note), 'gaterc throwaway: a selected plan is launched with params and notebook, its job recorded, then cancelled');
  calls.length = 0; const nojob = typeof H3.createThrowaway === 'function' ? await H3.createThrowaway(mk({ status: 'queued', reason: 'busy' }), 'A', {}) : { id: 'x' };
  ok(nojob.id === null && !calls.some((c) => c[0] === '/cancel') && /queued/.test(nojob.note), 'gaterc throwaway: a launch with no submitted job is never recorded (recordLaunch did not run)');
  const bad = typeof H3.createThrowaway === 'function' ? await H3.createThrowaway({ get: async () => ({ json: async () => ({}) }), post: async () => ({ status: () => 200, json: async () => ({ session_id: 's', runs: [{ plan_id: 'pending-throwaway', status: 'running', job_run_id: 1 }] }) }) }, 'A', {}) : { id: 'x' };
  ok(bad.id === null, 'gateopus throwaway: a non-unique plan id is never recorded (so never deleted)');
  ok(/createThrowaway\(page\.request, APP, ctx\.q\)/.test(W) && /tid = DELETE_RUN \|\| seeded/.test(W), 'gateopus runs_walk.mjs deletes only --delete-run or the throwaway it created');
}
{ // REQ-668 gaterc: an archive made through the API reaches the open list on its next refresh (about 8 s measured), so every Archived-section lookup after one waits (bounded 15 s), never one look
  ok(/pollUntil\(\(\) => has\(page, '\[data-run-section=archived\] \[data-run-row\]'\), \{ timeout: 15000 \}\)/.test(W), 'gaterc RUN-1 waits for the archived run to show under Show archived');
  ok(/pollUntil\(\(\) => has\(page, `\[data-run-section=archived\] \[data-run-row="\$\{tid\}"\]`\), \{ timeout: 15000 \}\)/.test(W), 'gaterc RUN-2 waits for the archived throwaway in the Archived section');
}
{ // REQ-668 gate4: the delete goes through the API and the open list drops the row on its next refresh, so the lookup waits (bounded 30 s), not the default 8 s
  ok(/'deleted throwaway still listed'/.test(W) && /data-run-row="\$\{tid\}"\]`\)\), \{ timeout: 30000 \}\), 'deleted throwaway still listed'/.test(W), 'gate4 RUN-2 waits up to 30 s for the deleted throwaway to leave the list');
}
{ // gate47j walkfix: RUN-2 in a later cell is PASS only when delete-confirm was proved (explicit/fixture throwaway, dry, or the first cell deleted its own throwaway); never PASS on a first cell that did not prove it
  const H4 = await import('./runs_helpers.mjs'); const f = H4.laterCellRag;
  ok(typeof f === 'function' && f({ deleteRun: null, dry: false, proved: true }) === 'PASS', 'walkfix: later cell is PASS after the first cell proved archive/restore/delete-confirm with its own throwaway');
  ok(typeof f === 'function' && f({ deleteRun: null, dry: false, proved: false }) === 'AMBER', 'walkfix: later cell stays AMBER when the first cell did not prove delete-confirm');
  ok(typeof f === 'function' && f({ deleteRun: 'T', dry: false, proved: false }) === 'PASS' && f({ deleteRun: null, dry: true, proved: false }) === 'PASS', 'walkfix: explicit throwaway or dry keeps PASS');
  ok(/laterCellRag\(\{ deleteRun: DELETE_RUN, dry: DRY, proved: deleteProved \}\)/.test(W) && /deleteProved = true/.test(W), 'walkfix runs_walk.mjs sets deleteProved only where the first cell passes and uses laterCellRag in later cells');
}
process.exit(fail);
