// REQ-1406 row W09 (time to first use case), read on a FINISHED Discover session (no new run is started).
// Row R1406_W09_api: from the session's own steps, the first non-placeholder use case lands (result_json.event_at) before the run ends: seconds from run start to first use case, and as a share of the run.
// Row R1406_W09_ui_<viewport>: the Monitor page of that session at 1440x900 and 1280x800 lists use-case cards, with no console error, page error or 4xx/5xx.
// Usage (submit_walk.py): walk1406.mjs c116w1 -- --session ID --database cat.schema --warehouse ID --start-ms 1797751810056 --end-ms 1797752713580
import { args, results, APP, currentToken, launch, openContext, settle, mark, since } from './walklib.mjs';

const a = args();
const out = a.out;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const res = results(out, { walk: 'walk1406', session: a.session });
const row = (r) => { res.rows.push(r); note(`${r.rag} ${r.id} ${(r.failures || []).join(' | ')} ${r.detail || ''}`); };
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();
const api = async (path) => {
  const r = await fetch(APP + path, { headers: { Authorization: `Bearer ${currentToken()}` } });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
};
const base = { inspire_database: a.database, warehouse_id: a.warehouse, session_id: a.session };

// same rule as frontend/src/lib/liveUseCases.js isPlaceholderName: a name under 5 chars or a field word is not a use case.
const placeholder = (n) => { const t = String(n ?? '').replace(/\s+/g, ' ').trim(); return t.length < 5 || /^(?:name|use case|use_case|usecase|title|type|id|domain|example|sample|placeholder|tbd|todo|n\/?a|none|null|undefined|untitled)$/i.test(t); };
const arr = (v) => (Array.isArray(v) ? v : []);
const ucNames = (rj) => [...arr(rj.use_cases), ...arr(rj.scored_use_cases)].map((u) => u && (u.name ?? u.Name)).concat(arr(rj.rows).map((r) => r && r.Name)).filter((n) => !placeholder(n));

const sess = await api(`/api/inspire/session?${q(base)}`);
const stepsRes = await api(`/api/inspire/steps?${q(base)}`);
const steps = Array.isArray(stepsRes.json.steps) ? stepsRes.json.steps : [];
const failures = [];
if (sess.status !== 200) failures.push(`session ${sess.status} ${sess.text.slice(0, 200)}`);
if (stepsRes.status !== 200) failures.push(`steps ${stepsRes.status} ${stepsRes.text.slice(0, 200)}`);
const startMs = Number(a['start-ms']) || Date.parse((sess.json.session || {}).created_at || '') || NaN;
const endMs = Number(a['end-ms']) || NaN;
const landed = steps.map((s) => ({ at: Date.parse(String((s.result_json || {}).event_at || s.last_updated || '')), names: ucNames(s.result_json || {}), prompt: (s.result_json || {}).prompt_name || '' }))
  .filter((s) => s.names.length && Number.isFinite(s.at)).sort((x, y) => x.at - y.at);
let detail = `steps ${steps.length}, steps with use cases ${landed.length}`;
if (!landed.length) failures.push('no step carries a use case with an event_at');
else if (!Number.isFinite(startMs)) failures.push('run start unknown: pass --start-ms');
else {
  const first = (landed[0].at - startMs) / 1000; const total = Number.isFinite(endMs) ? (endMs - startMs) / 1000 : NaN;
  detail += `, first use case "${landed[0].names[0]}" at ${Math.round(first)}s via ${landed[0].prompt}, run total ${Number.isFinite(total) ? Math.round(total) + 's' : 'unknown'}, share ${Number.isFinite(total) ? Math.round((100 * first) / total) + '%' : 'n/a'}, last step ${Math.round((landed[landed.length - 1].at - startMs) / 1000)}s`;
  if (first < 0) failures.push(`first use case before run start (${first}s)`);
  if (Number.isFinite(total) && first >= total) failures.push(`first use case lands at ${Math.round(first)}s, not before the run ends at ${Math.round(total)}s`);
  if (first > 20 * 60) failures.push(`first use case after 20 minutes (${Math.round(first)}s)`);
}
row({ id: 'R1406_W09_api', rag: failures.length ? 'FAIL' : 'PASS', failures, detail });

const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(log);
  const f = [];
  let d = '';
  try {
    await page.goto(`${APP}/#/monitor/${a.session}`, { waitUntil: 'domcontentloaded' });
    await settle(page, 8000);
    await page.locator('[data-live-use-case]').first().waitFor({ timeout: 30000 }).catch(() => {});
    const cards = await page.locator('[data-live-use-case]').count();
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /\/assets\/index-/.test(u)).map((u) => u.split('/').pop()));
    await page.screenshot({ path: `${out}/shots/R1406_W09_ui_${viewport}.png` });
    d = `${viewport} cards ${cards}, asset ${assets.join(',')}, url ${page.url().replace(APP, '')}`;
    if (!cards) f.push('the Monitor page lists no use-case card');
  } catch (e) { f.push(`walk error ${String(e.message).slice(0, 300)}`); }
  const s = since(log, m);
  for (const [k, v] of Object.entries(s)) if (['consoleErrors', 'pageErrors', 'badResponses'].includes(k) && v.length) f.push(`${k}: ${v.slice(0, 3).join(' ; ')}`);
  row({ id: `R1406_W09_ui_${viewport}`, rag: f.length ? 'FAIL' : 'PASS', failures: f, detail: d });
  await context.close();
}
await browser.close();
res.save();
process.exit(res.rows.every((r) => r.rag === 'PASS') ? 0 : 1);
