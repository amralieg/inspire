// REQ-1477 live row: a preview run that fails the unread-settings guard goes back to Genie with how to read each setting (or remove the widget).
// Picks the finished run with the most use cases (or --session), submits one Implement (outputs.app false, no App built) on one use case (--uc or the first row),
// waits at most --max-min, then records the job run ids and result states, and whether the status/live body shows the unread-settings guard and a fix round,
// or that the build finished with the guard never hit (every widget read). Screenshots of the Review page at 1440x900 and 1280x800 named REQ-1477_<viewport>.png.
// Usage (submit_walk.py): walk1477.mjs c115w4 -- [--session ID] [--uc ID] [--max-min 20] [--read-only] [--keep]
import { args, results, APP, launch, openContext, settle } from './walklib.mjs';
import { currentToken } from './walkToken.mjs';
import { pickSession } from './walk512.mjs';
import { runStatesOf, UNINSTALL_PATH, uninstallFailure, waitingDetail } from './walk1469States.mjs';

const a = args();
const out = a.out;
const MAX_MS = (Number(a['max-min']) || 20) * 60000;
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();
async function api(method, path, body) {
  const r = await fetch(APP + path, { method, headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = {}; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, ok: r.ok, json, text };
}
const res = results(out, { walk: 'walk1477' });
const row = (id, title, failures, detail) => { const r = { id, title, rag: failures.length ? 'FAIL' : 'PASS', failures, detail }; res.rows.push(r); note(`${r.rag} ${id} ${failures.join(' | ')} ${detail || ''}`); res.save(); };
const GUARD = /no step of this notebook reads/;
const DONE = /^(ready|ready_with_warnings|failed|uninstalled)/;

const browser = await launch();
const shots = {};
let session = a.session, uc = a.uc, defaults = {};
let log0 = null;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  if (viewport === 'desktop') {
    defaults = await page.evaluate(async () => (await fetch('/api/defaults')).json());
    session = await pickSession(page, a);
  }
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 90000 }).catch(() => {});
  await settle(page, 2000);
  if (viewport === 'desktop' && !uc) {
    const key = await page.locator('[data-use-case-row]').first().getAttribute('data-row-key').catch(() => null);
    const txt = await page.locator('[data-use-case-row]').first().innerText().catch(() => '');
    uc = (txt.match(/[A-Z]{2}\d+UC\d+/) || [key])[0];
  }
  shots[viewport] = `shots/REQ-1477_${viewport}_review.png`;
  await page.screenshot({ path: `${out}/${shots[viewport]}` }).catch(() => {});
  shots[viewport + '_log'] = { console: log.consoleErrors, page: log.pageErrors, bad: log.badResponses };
  await context.close();
}
await browser.close();
const dbq = () => q({ session_id: session, inspire_database: defaults.inspireDatabase, warehouse_id: defaults.warehouseId, use_case_id: uc });
note(`session ${session} uc ${uc} database ${defaults.inspireDatabase} warehouse ${defaults.warehouseId}`);
const statusOf = async () => { const r = await api('GET', `/api/inspire/implement/status?${dbq()}`); return { r, st: String(r.json.status || (r.json.latest || {}).status || '').toLowerCase() }; };
if (!uc) { row('R00_pick', 'a use case is picked', [`no use case row on run ${session}`], ''); process.exit(1); }
if (!a['read-only']) {
  const spec = { use_case_id: uc, use_case_name: 'Row 1477 check', vibes: 'Show the top accounts by risk', config: { warehouse_id: defaults.warehouseId }, outputs: { app: false, dashboard: false, genie: false, alert: false } };
  const s = await api('POST', `/api/inspire/implement/submit?${dbq()}`, { spec });
  row('R00_submit', 'implement/submit is accepted', s.ok ? [] : [`submit ${s.status} ${s.text.slice(0, 300)}`], `status ${s.status}`);
  if (!s.ok) process.exit(1);
}
const t0 = Date.now(); let finished = null;
for (;;) { const s = await statusOf(); if (DONE.test(s.st)) { finished = s; break; } if (Date.now() - t0 > MAX_MS) break; await sleep(10000); }
if (!finished) { const last = await statusOf(); row('R01_finish', 'the version finishes inside the wait', ['still running at the wait limit'], waitingDetail(last.r.json)); process.exit(2); }
const live = await api('GET', `/api/inspire/implement/live?${dbq()}`);
const all = finished.r.text + live.text;
const states = runStatesOf(finished.r.json);
const runIds = ((finished.r.json.runs || {}).runs || []).map((r) => `${r.run_id}:${r.state || r.life_cycle_state}`);
const guardHit = GUARD.test(all);
row('R01_status', 'REQ-1477 implement ends ready; if the unread-settings guard fired, a fix round followed and the run is SUCCESS', [
  ...(/^ready/.test(finished.st) ? [] : [`version status ${finished.st}`]),
  ...states.filter((s) => !/SUCCESS/.test(s)).map((s) => `run ${s}`)],
  `session ${session} uc ${uc} status ${finished.st}; guardHit ${guardHit}; runs ${runIds.join(',')}; steps ${(finished.r.json.steps || []).length}; message ${String((finished.r.json.latest || {}).status_message || '').slice(0, 300)}`);
res.rows.push({ id: 'REQ-1477_body', title: 'status body excerpt', rag: 'INFO', detail: all.slice(0, 3000), shots, defaults: { database: defaults.inspireDatabase } });
if (!a.keep && /^ready/.test(finished.st)) {
  const u = await api('POST', `${UNINSTALL_PATH}?${dbq()}`, {}); let s = null; const t1 = Date.now();
  while (u.ok && Date.now() - t1 < 180000) { s = await statusOf(); if (/uninstalled|failed/.test(s.st)) break; await sleep(10000); }
  row('R03_cleanup', 'D-33 the version is uninstalled', u.ok && s && /uninstalled/.test(s.st) ? [] : uninstallFailure(u, s ? s.st : ''), '');
}
res.save();
process.exit(res.rows.filter((r) => r.rag !== 'INFO').every((r) => r.rag === 'PASS') ? 0 : 1);
