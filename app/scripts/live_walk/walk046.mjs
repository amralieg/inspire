// REQ-046: a vibe build with an unmet ask publishes what was met and lists each unmet ask (no whole-build hold).
// Needs a finished discovery session. Usage (through submit_walk.py): walk046.mjs walk046 -- --session ID --uc N01-U01 --database cat.schema --warehouse ID [--max-min 45]
// Rows: V01 first build publishes, V02 a vibe with one answerable ask and one ask no table can answer still builds a new version, V03 the status text says it is published with the unmet ask and names it, V04 the page shows that text (1440x900 and 1280x800, 0 console errors, 0 4xx/5xx).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const TOKEN = process.env.WALK_TOKEN || '';
const MAX_MS = (Number(a['max-min']) || 45) * 60000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();
const db = () => q({ session_id: a.session, inspire_database: a.database, warehouse_id: a.warehouse, use_case_id: a.uc });
async function api(method, path, body) {
  const r = await fetch(APP + path, { method, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, ok: r.ok, json, text: text.slice(0, 300) };
}
const appName = `v046-${Date.now().toString(36)}`;
const specOf = (vibes) => ({ use_case_id: a.uc, use_case_name: 'Unmet ask check', vibes, config: { warehouse_id: a.warehouse }, outputs: { app: true, app_name: appName, app_access: 'sp', dashboard: false, genie_space: false } });
const statusOf = async () => { const r = await api('GET', `/api/inspire/implement/status?${db()}`); const l = r.json.latest || {}; return { st: String(r.json.status || r.json.state || l.status || ''), ver: Number(r.json.spec_version || l.spec_version || 0), text: JSON.stringify(r.json) }; };
const waitVer = async (minVer) => { const t0 = Date.now(); for (;;) { const s = await statusOf(); if (s.st === 'failed') throw new Error(`build failed: ${s.text.slice(0, 400)}`); if (/^ready/.test(s.st) && s.ver >= minVer) return s; if (Date.now() - t0 > MAX_MS) throw new Error(`timed out at version ${s.ver} ${s.st}`); await sleep(15000); } };

const UNMET = 'Show each customer the live weather forecast from an external weather service';
const res = results(out, { walk: 'walk046', session: a.session, uc: a.uc });
const row = (id, failures, detail) => { res.rows.push({ id, rag: failures.length ? 'FAIL' : 'PASS', failures, detail }); console.log(id, failures.length ? 'FAIL' : 'PASS', failures.join(' | '), detail || ''); res.save(); };
let v2 = null;
try {
  const r1 = await api('POST', `/api/inspire/implement/submit?${db()}`, { spec: specOf('Show the top accounts by value') });
  if (!r1.ok) throw new Error(`submit v1 ${r1.status} ${r1.text}`);
  const s1 = await waitVer(1);
  row('V01', [], `version ${s1.ver} ${s1.st}`);
  const r2 = await api('POST', `/api/inspire/implement/submit?${db()}`, { spec: specOf(`Add a count column to the table. ${UNMET}.`) });
  if (!r2.ok) throw new Error(`submit v2 ${r2.status} ${r2.text}`);
  v2 = await waitVer(s1.ver + 1);
  row('V02', v2.ver > s1.ver ? [] : [`version did not advance (${s1.ver} -> ${v2.ver})`], `version ${v2.ver} ${v2.st}`);
  const published = /is published with \d+ unmet asks?|published with 1 unmet ask/i.test(v2.text);
  const named = /weather/i.test(v2.text);
  row('V03', [...(published ? [] : ['status does not say "published with N unmet ask"']), ...(named ? [] : ['the unmet ask (weather) is not listed'])], v2.text.match(/.{0,80}unmet ask.{0,200}/i)?.[0] || v2.text.slice(0, 200));
} catch (e) { row(res.rows.length ? `V0${res.rows.length + 1}` : 'V01', [String(e.message || e)]); }
const browser = await launch();
try {
  for (const vp of ['desktop', 'laptop']) {
    const c = await openContext(browser, { viewport: vp, theme: 'light' }); const f = [];
    await c.page.goto(`${APP}/#/implement/${a.uc}?${q({ session: a.session })}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(c.page, 6000);
    const body = await c.page.evaluate(() => document.body.innerText);
    await c.page.screenshot({ path: `${out}/shots/REQ-046_${vp}.png` }).catch(() => {});
    if (!/unmet ask/i.test(body)) f.push('page does not show the unmet ask text');
    if (!/weather/i.test(body)) f.push('page does not name the unmet ask');
    const l = c.log; if (l.consoleErrors.length || l.pageErrors.length || l.badResponses.length) f.push(`console ${l.consoleErrors.length} page ${l.pageErrors.length} bad ${l.badResponses.join(',')}`);
    row(`V04-${vp}`, f, body.match(/.{0,60}unmet ask.{0,160}/i)?.[0] || '');
    await c.context.close();
  }
} finally { await browser.close(); res.save(); }
process.exit(res.rows.every((r) => r.rag === 'PASS') ? 0 : 1);
