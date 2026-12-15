// REQ-800 goals phase G21 timing: how long the Build MVP preflight (and the calls the click makes before it) take on the installed App. --out DIR
// Times GET sessions, results, implement/context, columns?, and POST implement/preflight (cold, then twice warm) with the Build MVP query. No secrets printed.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP } from './walklib.mjs';
const a = args(); const browser = await launch();
const { page, context, log } = await openContext(browser, { viewport: 'desktop' });
const out = { app: APP, timings: [] };
const timed = async (label, fn) => { const t = Date.now(); let r; try { r = await fn(); } catch (e) { r = { error: String(e.message).slice(0, 200) }; } const ms = Date.now() - t; out.timings.push({ label, ms, status: r && r.status }); return { ms, r }; };
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(3000);
const get = (u) => context.request.get(APP + u, { timeout: 120000 });
const defaults = JSON.parse(await (await get('/api/defaults')).text());
out.build = defaults.build; out.frontendBuild = defaults.frontendBuild;
const scope = new URLSearchParams({ inspire_database: defaults.inspireDatabase, warehouse_id: defaults.warehouseId });
const list = await timed('GET sessions', () => get(`/api/inspire/sessions?${scope}`));
const sessions = JSON.parse(await list.r.text()).sessions || [];
out.sessions = sessions.length;
let found = null;
for (const s of sessions.slice(0, 12)) {
  const sid = String(s.session_id || s.id);
  const res = await get(`/api/inspire/results?${scope}&session_id=${sid}`);
  const body = await res.text();
  const m = body.match(/\\?"(?:use_case_id|Use Case ID|id|No)\\?"\s*:\s*\\?"([A-Za-z0-9_.-]*UC[0-9]+|[A-Z]*[0-9]+-U[0-9]+)\\?"/);
  (out.tried = out.tried || []).push({ sid, status: res.status(), head: body.slice(0, 160), keys: Object.keys(s).slice(0, 12) });
  if (res.status() === 200 && m) { found = { sid, uc: m[1] }; break; }
}
out.found = found;
if (found) {
  const sc = new URLSearchParams({ ...Object.fromEntries(scope), session_id: found.sid });
  const pt = new URLSearchParams({ result_table: `${defaults.inspireDatabase}.walk800_probe_x` });
  await timed('GET implement/serving-endpoints (REST only)', () => get(`/api/inspire/implement/serving-endpoints?${sc}`));
  await timed('GET implement/history (one SQL round)', () => get(`/api/inspire/implement/history?${sc}&use_case_id=${found.uc}`));
  await timed('GET implement/history again', () => get(`/api/inspire/implement/history?${sc}&use_case_id=${found.uc}`));
  await timed('GET implement/output-check (SQL round + REST)', () => get(`/api/inspire/implement/output-check?${sc}&use_case_id=${found.uc}&${pt}`));
  await timed('GET implement/context', () => get(`/api/inspire/implement/context?${sc}&use_case_id=${found.uc}`));
  const spec = { use_case_id: found.uc, outputs: { app: false }, config: { result_table: `${defaults.inspireDatabase}.walk800_probe_${found.uc.toLowerCase().replace(/[^a-z0-9]/g, '_')}` }, sharing: { principals: [] } };
  const pq = new URLSearchParams({ result_table: spec.config.result_table, alert: '0', genie: '0', dashboard: '1', share: '0', principals: '[]', app_name: '', app_warehouse: '', merge_app: '' });
  for (let i = 0; i < 3; i++) {
    const t = await timed(`POST implement/preflight #${i + 1}${i ? ' warm' : ' cold'}`, () => context.request.post(`${APP}/api/inspire/implement/preflight?${sc}&use_case_id=${found.uc}&${pq}&capabilities=1`, { data: { spec }, timeout: 120000 }));
    const body = t.r.text ? await t.r.text() : '';
    try { const j = JSON.parse(body); out[`preflight${i + 1}`] = { status: t.r.status(), ms: t.ms, unknown: j.unknown, checks: Object.fromEntries(Object.entries(j.checks || {}).map(([k, v]) => [k, `${v.ok}${v.warn ? ' warn' : ''}`])) }; } catch { out[`preflight${i + 1}`] = { status: t.r.status && t.r.status(), ms: t.ms, body: body.slice(0, 300) }; }
  }
}
for (const [name, vp] of [['desktop', 'desktop'], ['laptop', 'laptop']]) {
  const c = await openContext(browser, { viewport: vp });
  if (found) { const t = Date.now(); await c.page.goto(`${APP}/#/review/${found.sid}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await c.page.waitForTimeout(6000); out.timings.push({ label: `Review page ${name}`, ms: Date.now() - t }); await c.page.screenshot({ path: `${a.out}/G21_${name}.png` }); }
  out[`ui_${name}`] = c.log;
}
out.log = log;
writeFileSync(`${a.out}/goals.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out.timings), JSON.stringify(out.found));
await browser.close();
