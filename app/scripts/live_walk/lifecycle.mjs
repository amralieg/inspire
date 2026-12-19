// REQ-800: the scripted live lifecycle lane. Runs the plan in lifecyclePlan.mjs against an installed App, as the walk SP, in one serverless job:
// install check, one discovery run, goals met, build + jobs succeed, a vibe change that adds a feature and UI, App still works, uninstall leaves nothing.
// Usage (through submit_walk.py): lifecycle.mjs lifecycle -- --tables c.s.t1,c.s.t2 --database cat.schema --warehouse ID [--business NAME] [--uc ID (default: the first use case discovery found)] [--build ASSET_HASH] [--max-min 90]
// Rows go to results.json (one RAG per step) and one screenshot per step; the first red step blocks the rest. D-33: the uninstall step is the cleanup.
import { writeFileSync, readFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { STEPS, runPlan, discoveryParams, launchRun, firstUseCaseId, walkToken, jobRunVerdict, builtAppUrl, scriptSrcs, featureServed, buildFailure } from './lifecyclePlan.mjs';

const a = args();
const out = a.out;
const MAX_MS = (Number(a['max-min']) || 90) * 60000;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();

async function api(method, path, body) {
  const r = await fetch(APP + path, { method, headers: { Authorization: `Bearer ${walkToken(process.env, readFileSync)}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, ok: r.ok, json: json || {}, text: text.slice(0, 300) };
}
const until = async (what, fn, ms = MAX_MS) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) throw new Error(`timed out waiting for ${what}`); await sleep(15000); } };
const fail = (...f) => ({ failures: f });

const ctx = { session: a.session || '', uc: a.uc || '', db: a.database, wh: a.warehouse, tables: String(a.tables || '').split(',').filter(Boolean), appName: `lifecycle-${Date.now().toString(36)}`, version: 0 };
const dbq = () => q({ session_id: ctx.session, inspire_database: ctx.db, warehouse_id: ctx.wh, use_case_id: ctx.uc });
const specOf = (extra = {}, vibes = 'Show the top accounts by risk') => ({ use_case_id: ctx.uc, use_case_name: 'Lifecycle check', vibes,
  config: { warehouse_id: ctx.wh }, outputs: { app: true, app_name: ctx.appName, app_access: 'sp', ...extra } });
const submit = (spec, more = {}) => api('POST', `/api/inspire/implement/submit?${dbq()}`, { spec, ...more });
const statusOf = async () => { const r = await api('GET', `/api/inspire/implement/status?${dbq()}`); return { r, st: String(r.json.status || r.json.state || (r.json.latest || {}).status || ''), ver: Number(r.json.spec_version || (r.json.latest || {}).spec_version || 0), body: r.json }; };
const built = (st) => st === 'ready' || st === 'ready_with_warnings';
const waitBuilt = (what, minVer) => until(what, async () => { const s = await statusOf(); if (s.st === 'failed') { const d = await api('GET', `/api/inspire/implement/diagnostics?${dbq()}`); throw new Error(`${what} failed: ${buildFailure(d.json)}`); } return built(s.st) && s.ver >= minVer ? s : null; });
const jobsOk = async () => { const s = await statusOf(); const v = jobRunVerdict(s.body); return { r: s.r, bad: v.bad, seen: v.seen, why: v.why }; };

const handlers = {
  async 'L01-install'() {
    const h = await api('GET', '/api/health'); const d = await api('GET', '/api/defaults');
    const hashes = (await (await fetch(APP + '/', { headers: { Authorization: `Bearer ${walkToken(process.env, readFileSync)}` } })).text()).match(/assets\/[\w.-]+\.(?:js|css)/g) || [];
    const f = [];
    if (h.status !== 200) f.push(`/api/health ${h.status}`);
    if (d.json.envSkipsSetupWizard !== true) f.push(`setup wizard not skipped (envSkipsSetupWizard=${d.json.envSkipsSetupWizard})`);
    if (a.build && !hashes.some((x) => x.includes(String(a.build)))) f.push(`served assets ${hashes.join(',') || 'none'} do not contain build ${a.build}`);
    return { failures: f, asserted: ['health', 'wizardSkipped', 'assetHash'], detail: `agent ${d.json.agentVersion} assets ${hashes.join(',')}` };
  },
  async 'L02-discovery'() {
    if (!ctx.db || !ctx.wh || !ctx.tables.length) return fail('--database, --warehouse and --tables are required');
    const body = { inspire_database: ctx.db, warehouse_id: ctx.wh, params: discoveryParams({ business: a.business, db: ctx.db, tables: ctx.tables, out: a.out }) };
    const l = await launchRun(() => api('POST', '/api/run', body), { sleep });
    if (!l.ok || !l.json.run_id) return fail(`/api/run ${l.status} ${l.text}`);
    const run = await until(`run ${l.json.run_id}`, async () => { const s = await api('GET', `/api/run/${l.json.run_id}`); return s.json.life_cycle_state === 'TERMINATED' || s.json.life_cycle_state === 'INTERNAL_ERROR' ? s.json : null; });
    ctx.runId = l.json.run_id;
    return { failures: run.result_state === 'SUCCESS' ? [] : [`run ${l.json.run_id} ${run.life_cycle_state}/${run.result_state}: ${run.state_message || ''}`], asserted: ['runLaunched', 'runSuccess'], detail: `run ${l.json.run_id}` };
  },
  async 'L03-goals'() {
    const s = await until('discovery session', async () => { const r = await api('GET', `/api/inspire/sessions?${q({ inspire_database: ctx.db, warehouse_id: ctx.wh })}`); const list = r.json.sessions || []; return list.length ? list : null; }, 300000);
    ctx.session = ctx.session || String((s[0] || {}).session_id || '');
    const sess = await api('GET', `/api/inspire/session?${dbq()}`);
    const ucs = await api('GET', `/api/inspire/usecases?${dbq()}`);
    const n = (ucs.json.usecases || ucs.json.use_cases || (Array.isArray(ucs.json) ? ucs.json : [])).length;
    ctx.uc = ctx.uc || firstUseCaseId(ucs.json);
    const f = [];
    const se = sess.json.session || {};
    if (!(Number(se.completed_percent) >= 100 || /ready|complete|finished/i.test(String(se.processing_status)))) f.push(`session ${ctx.session} not finished: ${se.processing_status} ${se.completed_percent}%`);
    if (!n) f.push(`session ${ctx.session} has no use cases`);
    if (n && !ctx.uc) f.push(`session ${ctx.session} use cases carry no id`);
    return { failures: f, asserted: ['sessionFinished', 'useCasesFound'], detail: `session ${ctx.session}, ${n} use cases` };
  },
  async 'L04-build'() {
    const r = await submit(specOf({ dashboard: false, genie_space: false }));
    if (!r.ok) return fail(`implement/submit ${r.status} ${r.text}`);
    const s = await waitBuilt('first build', 1); ctx.version = s.ver;
    const j = await jobsOk();
    return { failures: [...(j.bad ? [`a job run failed or unreadable (${j.why})`] : []), ...(j.seen ? [] : [`no job run reports SUCCESS (${j.why})`])], asserted: ['buildBuilt', 'jobsSucceeded'], detail: `version ${s.ver} ${s.st}` };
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
    // REQ-189: read the BUILT App (its own URL), never the static app-look catalog.
    const built = builtAppUrl(APP, ctx.appName); const texts = []; let served = 'no built App URL';
    if (built) {
      const hdr = { Authorization: `Bearer ${walkToken(process.env, readFileSync)}` };
      const page = await fetch(built, { headers: hdr }).catch((e) => ({ status: 0, text: async () => String(e.message) }));
      const html = await page.text(); texts.push(html); served = `built App ${page.status}`;
      for (const src of scriptSrcs(html)) { const r = await fetch(new URL(src, built + '/'), { headers: hdr }).catch(() => null); if (r && r.ok) texts.push(await r.text()); }
    }
    const h = await api('GET', '/api/health');
    const browser = await launch(); const f = [];
    try {
      for (const vp of ['desktop', 'laptop']) { // 1440x900 and 1280x800, one screenshot each
        const c = await openContext(browser, { viewport: vp, theme: 'light' });
        await c.page.goto(`${APP}/#/implement/${ctx.uc}?${q({ session: ctx.session })}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(c.page, 4000);
        await c.page.screenshot({ path: `${out}/shots/L06-app-works_${vp}.png` }).catch(() => {});
        const l = c.log; if (l.consoleErrors.length || l.pageErrors.length || l.badResponses.length) f.push(`${vp}: console ${l.consoleErrors.length} page ${l.pageErrors.length} bad ${l.badResponses.join(',')}`);
        await c.context.close().catch(() => {});
      }
    } finally { await browser.close(); }
    if (h.status !== 200) f.push(`health ${h.status}`);
    if (!featureServed(texts, 'Risk')) f.push(`the built App does not serve the Risk feature (${served}, ${texts.length} texts read)`);
    return { failures: f, asserted: ['health', 'featureServed', 'uiOpens'], detail: served };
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

const res = results(out, { walk: 'lifecycle', tables: ctx.tables, database: ctx.db });
// --smoke: only the read-only install check runs (health, defaults, assets); every later step is NOT-RUN. Proves the job, token and App reach; starts no run and builds nothing.
const smokeOnly = (r) => (r.id === STEPS[0].id ? r : { ...r, rag: 'NOT-RUN', cause: '--smoke' });
const rows = a.smoke ? (await runPlan(STEPS, { ...handlers, ...Object.fromEntries(STEPS.slice(1).map((s) => [s.id, async () => ({ asserted: s.asserts })])) }, ctx)).map(smokeOnly) : await runPlan(STEPS, handlers, ctx);
for (const r of rows) { res.rows.push(r); note(`${r.rag} ${r.id} ${r.failures.join(' | ')} ${r.detail || ''}`); }
res.save();
writeFileSync(`${out}/lifecycle.txt`, rows.map((r) => `${r.id} ${r.rag} ${r.failures.join('; ') || r.detail}`).join('\n') + '\n');
process.exit(rows.every((r) => r.rag === 'PASS' || r.rag === 'NOT-RUN') ? 0 : 1);
