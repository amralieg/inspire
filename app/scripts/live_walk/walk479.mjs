// REQ-479 live walk: Build on a source table the App service principal cannot grant on (it may read, it does not manage).
// Expect: no permission message anywhere, the grants made with the person token (the walk principal), a recipient named at most once, no 4xx/5xx or console error.
// Usage (through submit_walk.py): walk479.mjs walk479 -- --tables c.s.t --database cat.schema --warehouse ID --app-sp CLIENT_ID [--session ID] [--uc N01-U01] [--max-min 60]
// Rows: R479-install, R479-discovery, R479-build (API answer), R479-grants (Unity Catalog grants on the table), R479-ui-desktop / R479-ui-laptop (1440x900, 1280x800, one screenshot each).
// D-33: the last step uninstalls the use case it built (the App, schema and folder are deleted by the builder).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { newWalkSessionId, permissionMessages, namedTwice, discoveryRunBody, followRunLaunch, useCaseRows, pickUseCaseId, submitWithPersonGrant, buildWithAppGrant, statusLine, submitAfterQueued } from './walk479lib.mjs';

const a = args();
const out = a.out;
const TOKEN = process.env.WALK_TOKEN || '';
const HOST = (process.env.WALK_HOST || '').replace(/\/$/, '');
const MAX_MS = (Number(a['max-min']) || 60) * 60000;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();
async function call(base, method, path, body) {
  const r = await fetch(base + path, { method, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, ok: r.ok, json, text: text.slice(0, 400) };
}
const api = (m, p, b) => call(APP, m, p, b);
const until = async (what, fn, ms = MAX_MS) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) throw new Error(`timed out waiting for ${what}`); await sleep(15000); } };

const tables = String(a.tables || '').split(',').filter(Boolean);
const ctx = { session: a.session || '', uc: a.uc || 'N01-U01', db: a.database, wh: a.warehouse, appName: `q479-${Date.now().toString(36)}`, version: 0 };
const dbq = () => q({ session_id: ctx.session, inspire_database: ctx.db, warehouse_id: ctx.wh, use_case_id: ctx.uc });
const spec = (extra = {}) => ({ use_case_id: ctx.uc, use_case_name: 'Access check', vibes: 'Show the top accounts by risk', config: { warehouse_id: ctx.wh }, outputs: { app: true, app_name: ctx.appName, app_access: 'sp', ...extra } });
const statusOf = async () => { const r = await api('GET', `/api/inspire/implement/status?${dbq()}`); return { http: r.status, err: r.text, st: String(r.json.status || r.json.state || (r.json.latest || {}).status || ''), ver: Number(r.json.spec_version || (r.json.latest || {}).spec_version || 0), body: r.json }; };
const built = (st) => st === 'ready' || st === 'ready_with_warnings';

const res = results(out, { walk: 'walk479', tables, database: ctx.db });
const rows = [];
const row = (id, failures, detail) => { const r = { id, rag: failures.length ? 'FAIL' : 'PASS', failures, detail }; rows.push(r); res.rows.push(r); note(`${r.rag} ${id} ${failures.join(' | ')} ${detail || ''}`); res.save(); return !failures.length; };

async function main() {
  // install
  const h = await api('GET', '/api/health'); const d = await api('GET', '/api/defaults');
  const hashes = (await (await fetch(APP + '/', { headers: { Authorization: `Bearer ${TOKEN}` } })).text()).match(/assets\/[\w.-]+\.(?:js|css)/g) || [];
  const f0 = [];
  if (h.status !== 200) f0.push(`/api/health ${h.status}`);
  if (d.json.envSkipsSetupWizard !== true) f0.push('setup wizard not skipped');
  if (a.build && !hashes.some((x) => x.includes(String(a.build)))) f0.push(`served assets ${hashes.join(',')} do not contain build ${a.build}`);
  if (!row('R479-install', f0, `agent ${d.json.agentVersion} assets ${hashes.join(',')}`)) return;

  if (!ctx.session) {
    if (!ctx.db || !ctx.wh || !tables.length) return void row('R479-discovery', ['--database, --warehouse and --tables are required']);
    ctx.session = newWalkSessionId();
    const l = await followRunLaunch(await api('POST', '/api/run', discoveryRunBody({ business: 'Access check', db: ctx.db, wh: ctx.wh, tables, out: a.out, session: ctx.session })), api);
    if (!l.ok || !l.json.run_id) return void row('R479-discovery', [`/api/run ${l.status} ${l.text}`]);
    const run = await until(`run ${l.json.run_id}`, async () => { const s = await api('GET', `/api/run/${l.json.run_id}`); return ['TERMINATED', 'INTERNAL_ERROR'].includes(s.json.life_cycle_state) ? s.json : null; });
    if (run.result_state !== 'SUCCESS') return void row('R479-discovery', [`run ${l.json.run_id} ${run.life_cycle_state}/${run.result_state}: ${run.state_message || ''}`]);
    const list = await until('discovery session', async () => { const r = await api('GET', `/api/inspire/sessions?${q({ inspire_database: ctx.db, warehouse_id: ctx.wh })}`); return (r.json.sessions || []).some((x) => String(x.session_id) === ctx.session) ? r.json.sessions : null; }, 300000);
    const ucs = await api('GET', `/api/inspire/usecases?${dbq()}`);
    const n = useCaseRows(ucs.json).length;
    ctx.uc = pickUseCaseId(ucs.json, a.uc);
    if (!row('R479-discovery', n && ctx.uc ? [] : [`session ${ctx.session} has no use cases`], `run ${l.json.run_id} session ${ctx.session}, ${n} use cases, building on ${ctx.uc}`)) return;
  }

  if (a.session && !a.uc) { // an earlier discovery is reused: build on a use case that session holds
    ctx.uc = pickUseCaseId((await api('GET', `/api/inspire/usecases?${dbq()}`)).json, '');
    if (!row('R479-discovery', ctx.uc ? [] : [`session ${ctx.session} has no use cases`], `reused session ${ctx.session}, building on ${ctx.uc}`)) return;
  }

  // Build: the walk principal is the person; the App SP reads the table but does not manage it.
  // SEC-01 (W1): the page offers the person's own Grant click on a 409 app_unreadable (can_grant true); the walk clicks it with the person token and submits again.
  const idle = () => until('the running build to end', async () => { const x = await statusOf(); return built(x.st) || x.st === 'failed' ? x : null; });
  const submitBuild = () => submitAfterQueued(() => api('POST', `/api/inspire/implement/submit?${dbq()}`, { spec: spec({ dashboard: false, genie_space: false }) }), idle);
  const built1 = await submitWithPersonGrant(submitBuild,
    (t) => api('POST', `/api/inspire/implement/grant-access?${dbq()}&kind=source_tables`, { tables: t }));
  const sub = built1.final;
  const f1 = [];
  if (built1.granted) note(`grant offer ${built1.first.status} on ${(built1.first.json.app_unreadable.tables || []).join(',')}; grant-access ${built1.granted.status} ${JSON.stringify(built1.granted.json).slice(0, 200)}`);
  if (!sub.ok) f1.push(`implement/submit ${sub.status} ${sub.text}`);
  if (sub.json.waiting_for_access === true) f1.push(`Build answered waiting_for_access: ${JSON.stringify(sub.json.tables || []).slice(0, 200)}`);
  const said = permissionMessages(JSON.stringify(sub.json));
  if (said.length) f1.push(`permission message in the submit answer: ${said.join(' | ')}`);
  if ((sub.json.warnings || []).length) f1.push(`warnings: ${JSON.stringify(sub.json.warnings).slice(0, 200)}`);
  // The wait ends on the first built or failed status and names the last status it saw when it times out (run 832218206477050 only said "timed out").
  let last = '';
  const waitTerminal = () => until('first build', async () => { const x = await statusOf(); last = statusLine(x); return built(x.st) || x.st === 'failed' ? x : null; })
    .catch((e) => { throw new Error(`${e.message} (last status: ${last})`); });
  const appGrant = async () => api('POST', `/api/inspire/implement/app-reads?${dbq()}`, { action: 'grant' });
  const bw = f1.length ? { final: { st: 'skipped', ver: 0, body: {} }, grant: null } : await buildWithAppGrant({ wait: waitTerminal, grantApp: appGrant, resubmit: submitBuild });
  if (bw.grant) note(`App read grant with the person token: ${bw.grant.status} ${JSON.stringify(bw.grant.json).slice(0, 200)}; rebuilt ${bw.rebuilt}`);
  const s = bw.final;
  if (s.st === 'failed') throw new Error(`build failed: ${JSON.stringify(s.body).slice(0, 300)}`);
  const said2 = permissionMessages(JSON.stringify(s.body));
  if (said2.length) f1.push(`permission message in the build status: ${said2.join(' | ')}`);
  const dup = namedTwice(JSON.stringify([sub.json, s.body]));
  if (dup.length) f1.push(`recipient named more than once: ${dup.join(', ')}`);
  ctx.version = s.ver;
  if (!row('R479-build', f1, `version ${s.ver} ${s.st}`)) return;

  // Unity Catalog: the builder service principal now holds SELECT on the source table, granted by the walk principal.
  const tbl = tables[0];
  const eff = await call(HOST, 'GET', `/api/2.1/unity-catalog/effective-permissions/table/${encodeURIComponent(tbl)}`);
  const asg = (eff.json.privilege_assignments || []).filter((p) => (p.privileges || []).some((x) => x.privilege === 'SELECT' && !x.inherited_from_name));
  const f2 = eff.ok ? [] : [`effective-permissions ${eff.status} ${eff.text}`];
  const sub2 = await api('GET', `/api/inspire/implement/status?${dbq()}`);
  const builder = String((sub2.json.latest || sub2.json).builder_sp || (sub2.json.latest || sub2.json).run_as || '');
  if (eff.ok && builder && !asg.some((p) => p.principal === builder)) f2.push(`builder ${builder} holds no direct SELECT on ${tbl}`);
  row('R479-grants', f2, `direct SELECT holders on ${tbl}: ${asg.length}; builder ${builder || 'not reported by status'}`);

  // UI at both viewports: the Implement screen shows no permission message, no console error, no 4xx/5xx.
  for (const viewport of ['desktop', 'laptop']) {
    const browser = await launch(); const f = [];
    try {
      const c = await openContext(browser, { viewport, theme: 'light' });
      await c.page.goto(`${APP}/#/implement/${ctx.uc}?${q({ session: ctx.session })}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(c.page, 5000);
      await c.page.screenshot({ path: `${out}/shots/R479-ui_${viewport}.png` }).catch(() => {});
      const text = await c.page.locator('body').innerText().catch(() => '');
      const said3 = permissionMessages(text); if (said3.length) f.push(`screen shows a permission message: ${said3.join(' | ')}`);
      const dup3 = namedTwice(text); if (dup3.length) f.push(`recipient named more than once on screen: ${dup3.join(', ')}`);
      const l = c.log; if (l.consoleErrors.length || l.pageErrors.length || l.badResponses.length) f.push(`console ${l.consoleErrors.length} page ${l.pageErrors.length} bad ${l.badResponses.join(',')}`);
    } finally { await browser.close(); }
    row(`R479-ui-${viewport}`, f, viewport === 'desktop' ? '1440x900' : '1280x800');
  }

  // D-33: uninstall what the Build created.
  const un = await api('POST', `/api/inspire/implement/submit?${dbq()}`, { spec: { ...spec(), uninstall: true } });
  const done = un.ok ? await until('uninstall', async () => { const x = await statusOf(); return /uninstalled/i.test(x.st) || x.st === 'failed' ? x : null; }).catch((e) => ({ st: e.message })) : { st: `submit ${un.status}` };
  row('R479-cleanup', /uninstalled/i.test(done.st) ? [] : [`uninstall status ${done.st}`], 'use case assets');
}
try { await main(); } catch (e) { row('R479-walk', [`threw: ${String(e.message).split('\n')[0].slice(0, 300)}`]); }
res.save();
writeFileSync(`${out}/walk479.txt`, rows.map((r) => `${r.id} ${r.rag} ${r.failures.join('; ') || r.detail}`).join('\n') + '\n');
process.exit(rows.every((r) => r.rag === 'PASS') ? 0 : 1);
