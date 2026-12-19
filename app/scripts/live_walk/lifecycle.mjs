// REQ-800: the scripted live lifecycle lane. Runs the plan in lifecyclePlan.mjs against an installed App, as the walk SP, in one serverless job:
// install check, one discovery run, goals met, build + jobs succeed, a vibe change that adds a feature and UI, App still works, uninstall leaves nothing.
// Usage (through submit_walk.py): lifecycle.mjs lifecycle -- --tables c.s.t1,c.s.t2 --database cat.schema --warehouse ID [--business NAME] [--uc N01-U01] [--build ASSET_HASH] [--max-min 90] [--smoke] [--stop-after STEP] [--app-sp APP_SP_CLIENT_ID]
// Rows go to results.json (one RAG per step) and one screenshot per step; the first red step blocks the rest. D-33: the uninstall step is the cleanup.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { STEPS, runPlan, laterSteps, launchBody, followLaunch, snapshotLogLines, firstUseCaseId, useCaseIds, submitOnFreeUseCase, ownSession, timeoutDetail, sessionFinished, authLost } from './lifecyclePlan.mjs';
import { currentToken } from './walkToken.mjs';
import { ownRunFolder } from './fixture.mjs';

const a = args();
const out = a.out;
const MAX_MS = (Number(a['max-min']) || 90) * 60000;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();

async function api(method, path, body) {
  const r = await fetch(APP + path, { method, headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, ok: r.ok, json: json || {}, text: text.slice(0, 300) };
}
const until = async (what, fn, ms = MAX_MS) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) throw new Error(`timed out waiting for ${what}`); await sleep(15000); } };
const fail = (...f) => ({ failures: f });

const ctx = { session: a.session || '', uc: a.uc || '', db: a.database, wh: a.warehouse, tables: String(a.tables || '').split(',').filter(Boolean), appName: `lifecycle-${Date.now().toString(36)}`, business: a.business || `Lifecycle check ${Date.now().toString(36)}`, version: 0 };
const dbq = () => q({ session_id: ctx.session, inspire_database: ctx.db, warehouse_id: ctx.wh, use_case_id: ctx.uc });
const specOf = (extra = {}, vibes = 'Show the top accounts by risk') => ({ use_case_id: ctx.uc, use_case_name: 'Lifecycle check', vibes,
  config: { warehouse_id: ctx.wh }, outputs: { app: true, app_name: ctx.appName, app_access: 'sp', ...extra } });
const submit = async (spec, more = {}) => (ctx.appSubmitted = true, followLaunch(await api('POST', `/api/inspire/implement/submit?${dbq()}`, { spec, ...more }), (p) => api('GET', p)));
const statusOf = async () => { const r = await api('GET', `/api/inspire/implement/status?${dbq()}`); const lost = authLost(r); if (lost) throw new Error(lost); return { r, st: String(r.json.status || r.json.state || (r.json.latest || {}).status || ''), ver: Number(r.json.spec_version || (r.json.latest || {}).spec_version || 0), body: r.json }; };
const built = (st) => st === 'ready' || st === 'ready_with_warnings';
const waitBuilt = async (what, minVer) => { let last = null; try { return await until(what, async () => { const s = await statusOf(); last = s.body; if (s.st === 'failed') throw new Error(`${what} failed: ${JSON.stringify(s.body).slice(0, 300)}`); return built(s.st) && s.ver >= minVer ? s : null; }); } catch (e) { throw /^timed out/.test(e.message) ? new Error(timeoutDetail(what, last)) : e; } };
const jobsOk = async () => { const r = await api('GET', `/api/inspire/implement/live?${dbq()}`); const runs = JSON.stringify(r.json.runs || r.json.job_runs || []); return { r, bad: /"result_state":"(FAILED|TIMEDOUT|CANCELED)"/.test(runs) || !r.ok, seen: /"result_state":"SUCCESS"/.test(runs) }; };

const handlers = {
  async 'L01-install'() {
    const h = await api('GET', '/api/health'); const d = await api('GET', '/api/defaults');
    const hashes = (await (await fetch(APP + '/', { headers: { Authorization: `Bearer ${currentToken()}` } })).text()).match(/assets\/[\w.-]+\.(?:js|css)/g) || [];
    const f = [];
    if (h.status !== 200) f.push(`/api/health ${h.status}`);
    if (d.json.envSkipsSetupWizard !== true) f.push(`setup wizard not skipped (envSkipsSetupWizard=${d.json.envSkipsSetupWizard})`);
    if (a.build && !hashes.some((x) => x.includes(String(a.build)))) f.push(`served assets ${hashes.join(',') || 'none'} do not contain build ${a.build}`);
    return { failures: f, asserted: ['health', 'wizardSkipped', 'assetHash'], detail: `agent ${d.json.agentVersion} assets ${hashes.join(',')}` };
  },
  async 'L02-discovery'() {
    if (!ctx.db || !ctx.wh || !ctx.tables.length) return fail('--database, --warehouse and --tables are required');
    ctx.outFolder = ctx.outFolder || await ownRunFolder({ appSp: a['app-sp'], stamp: Date.now().toString(36) });
    const l = await followLaunch(await api('POST', '/api/run', launchBody({ business: ctx.business, db: ctx.db, tables: ctx.tables, out: ctx.outFolder, warehouse: ctx.wh })), (p) => api('GET', p));
    if (!l.ok || !l.json.run_id) {
      const logs = await fetch(APP + '/logz', { headers: { Authorization: `Bearer ${currentToken()}` } }).then((r) => r.text()).catch(() => '');
      return fail(`/api/run ${l.status} ${l.text}`, ...snapshotLogLines(logs).map((x) => `app log: ${x}`));
    }
    const run = await until(`run ${l.json.run_id}`, async () => { const s = await api('GET', `/api/run/${l.json.run_id}`); return s.json.life_cycle_state === 'TERMINATED' || s.json.life_cycle_state === 'INTERNAL_ERROR' ? s.json : null; });
    ctx.runId = l.json.run_id;
    return { failures: run.result_state === 'SUCCESS' ? [] : [`run ${l.json.run_id} ${run.life_cycle_state}/${run.result_state}: ${run.state_message || ''}`], asserted: ['runLaunched', 'runSuccess'], detail: `run ${l.json.run_id}` };
  },
  async 'L03-goals'() {
    const own = await until('discovery session', async () => { const r = await api('GET', `/api/inspire/sessions?${q({ inspire_database: ctx.db, warehouse_id: ctx.wh })}`); return ownSession(r.json.sessions, ctx.business); }, 300000);
    ctx.session = ctx.session || String(own.session_id || '');
    const sess = await until(`session ${ctx.session} to finish`, async () => { const r = await api('GET', `/api/inspire/session?${dbq()}`); const se = r.json.session || {}; return sessionFinished(se) ? r : null; }, 1800000).catch(async () => api('GET', `/api/inspire/session?${dbq()}`));
    const ucs = await api('GET', `/api/inspire/usecases?${dbq()}`);
    const n = (ucs.json.usecases || ucs.json.use_cases || (Array.isArray(ucs.json) ? ucs.json : [])).length;
    ctx.ucs = useCaseIds(ucs.json);
    ctx.uc = ctx.uc || firstUseCaseId(ucs.json);
    const f = [];
    const se = sess.json.session || {};
    if (!sessionFinished(se)) f.push(`session ${ctx.session} not finished: ${se.processing_status} ${se.completed_percent}%`);
    if (!n) f.push(`session ${ctx.session} has no use cases`);
    return { failures: f, asserted: ['sessionFinished', 'useCasesFound'], detail: `session ${ctx.session}, ${n} use cases` };
  },
  async 'L04-build'() {
    if (!ctx.uc) return fail('no use case id: L03 found none and --uc was not given');
    const pick = await submitOnFreeUseCase(ctx.uc ? [ctx.uc, ...(ctx.ucs || []).filter((x) => x !== ctx.uc)] : [], (id) => { ctx.uc = id; return submit(specOf({ dashboard: false, genie_space: false })); });
    const r = pick.r;
    if (!pick.id) return fail(`implement/submit ${r.status} ${r.text}`);
    ctx.uc = pick.id;
    const s = await waitBuilt('first build', 1); ctx.version = s.ver;
    const j = await jobsOk();
    return { failures: [...(j.bad ? [`a job run failed or live unreadable ${j.r.status}`] : []), ...(j.seen ? [] : ['no job run reports SUCCESS'])], asserted: ['buildBuilt', 'jobsSucceeded'], detail: `version ${s.ver} ${s.st}` };
  },
  async 'L05-vibe'() {
    const vibe = `Add a Risk score column and a Risk filter dropdown to the page (lifecycle ${ctx.appName})`;
    const r = await submit(specOf({ dashboard: false, genie_space: false }, vibe));
    if (!r.ok) return fail(`vibe submit ${r.status} ${r.text}`);
    const s = await waitBuilt('vibe build', ctx.version + 1);
    const j = await jobsOk();
    const asked = JSON.stringify(s.body).includes('Risk');
    const f = [...(s.ver > ctx.version ? [] : [`version did not advance (${ctx.version} -> ${s.ver})`]), ...(j.bad ? ['a job run failed'] : []), ...(asked ? [] : ['the vibe is not on the built version'])];
    ctx.version = s.ver;
    return { failures: f, asserted: ['versionAdvanced', 'jobsSucceeded', 'featureAsked'], detail: `version ${s.ver}` };
  },
  async 'L06-app-works'() {
    const look = await api('GET', `/api/inspire/implement/app-look?${dbq()}`);
    const h = await api('GET', '/api/health');
    const browser = await launch(); const f = [];
    try {
      const c = await openContext(browser, { viewport: 'desktop', theme: 'light' });
      await c.page.goto(`${APP}/#/build/${ctx.session}/${ctx.uc}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(c.page, 4000);
      await c.page.screenshot({ path: `${out}/shots/L06-app-works_desktop.png` }).catch(() => {});
      const l = c.log; if (l.consoleErrors.length || l.pageErrors.length || l.badResponses.length) f.push(`console ${l.consoleErrors.length} page ${l.pageErrors.length} bad ${l.badResponses.join(',')}`);
    } finally { await browser.close(); }
    if (h.status !== 200) f.push(`health ${h.status}`);
    if (!JSON.stringify(look.json).includes('Risk')) f.push(`the built App does not serve the Risk feature (app-look ${look.status})`);
    return { failures: f, asserted: ['health', 'featureServed', 'uiOpens'], detail: `app-look ${look.status}` };
  },
  async 'L07-uninstall'() {
    const r = await submit({ ...specOf(), uninstall: true });
    if (!r.ok) return fail(`uninstall submit ${r.status} ${r.text}`);
    const s = await until('uninstall', async () => { const x = await statusOf(); return /uninstalled/i.test(x.st) || x.st === 'failed' ? x : null; });
    const u = await api('GET', `/api/inspire/implement/usecase-assets?${dbq()}`);
    const left = JSON.stringify(u.json).match(/"(app_name|job_id|dashboard_id|genie_space_id|notebook_path)":\s*"?[^",}\s]+/g) || [];
    return { failures: [...(/uninstalled/i.test(s.st) ? [] : [`status ${s.st}`]), ...left.map((x) => `left behind: ${x}`)], asserted: ['assetsGone'], detail: s.st };
  },
};

// REQ-1479 (D-33): when a red step blocked L07, the App this walk built is still alive; uninstall it here so a failed walk leaves no App behind (the workspace App limit failed 7 runs in 3 h).
const cleanup = async () => {
  const r = await submit({ ...specOf(), uninstall: true });
  if (!r.ok) throw new Error(`uninstall submit ${r.status} ${r.text}`);
  const s = await until('cleanup uninstall', async () => { const x = await statusOf(); return /uninstalled/i.test(x.st) || x.st === 'failed' ? x : null; }, 900000);
  if (!/uninstalled/i.test(s.st)) throw new Error(`status ${s.st}`);
};
const res = results(out, { walk: 'lifecycle', tables: ctx.tables, database: ctx.db });
// --smoke: only the read-only install check runs (health, defaults, assets); every later step is NOT-RUN. Proves the job, token and App reach; starts no run and builds nothing.
const smokeOnly = (r) => (r.id === STEPS[0].id ? r : { ...r, rag: 'NOT-RUN', cause: '--smoke' });
// --stop-after STEP (REQ-080): steps after STEP are NOT-RUN, the built App stays (no cleanup) so a second walk can open its pages; the cleanup is then owned_cleanup.py (D-33).
const later = laterSteps(STEPS, a.smoke ? STEPS[0].id : a['stop-after']);
const skipped = (r) => (later.has(r.id) ? { ...r, rag: 'NOT-RUN', cause: a.smoke ? '--smoke' : `--stop-after ${a['stop-after']}` } : r);
const noop = Object.fromEntries(STEPS.filter((s) => later.has(s.id)).map((s) => [s.id, async () => ({ asserted: s.asserts })]));
const rows = (await runPlan(STEPS, { ...handlers, ...noop }, ctx, later.size ? {} : { cleanup })).map(skipped);
writeFileSync(`${out}/lifecycle_ctx.json`, JSON.stringify({ session: ctx.session, uc: ctx.uc, database: ctx.db, warehouse: ctx.wh, appName: ctx.appName, version: ctx.version }));
for (const r of rows) { res.rows.push(r); note(`${r.rag} ${r.id} ${r.failures.join(' | ')} ${r.detail || ''}${r.cleanup ? ` cleanup ${r.cleanup}` : ''}`); }
res.save();
writeFileSync(`${out}/lifecycle.txt`, rows.map((r) => `${r.id} ${r.rag} ${r.failures.join('; ') || r.detail}`).join('\n') + '\n');
process.exit(rows.every((r) => r.rag === 'PASS' || r.rag === 'NOT-RUN') ? 0 : 1);
