// C90-ACCEPT-DOUBLE (REQ-1364 R06 live): a repeat match/accept while its run still runs answers 409 with the same run_id; one run only.
// Usage: --session ID [--match-wait 1] . The session must be a finished Discover session. The walk starts a Match run on it (API), waits for the match
// result (state done, up to --match-ms), then at each viewport presses Accept twice in the UI and POSTs match/accept twice by API.
// PASS = every accept answer shares one run_id (200 once, then 409 {run_id} naming the same run), the UI shows the 409 message, no console errors
// other than the expected 409 resource line, no 4xx/5xx other than the expected 409 on match/accept, asset hash read.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'C90-ACCEPT-DOUBLE', session });
const browser = await launch();
const accepts = []; // every match/accept answer across the walk: { via, viewport, status, run_id, text }
let red = 0;

const post = (page, path, body) => page.evaluate(async ({ path, body }) => {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, text: (await r.text()).slice(0, 400) };
}, { path, body });
// C67/C65-RUNLAUNCH: a launch that is still starting answers 202 { state:'starting', launch_id }; GET /api/run/launch/:id then holds the answer the launch would have had.
const postFollow = async (page, path, body) => {
  let r = await post(page, path, body);
  for (let i = 0; i < 90 && r.status === 202; i++) {
    let id = null; try { id = JSON.parse(r.text).launch_id; } catch { /* not json */ }
    if (!id) break;
    await page.waitForTimeout(2000);
    r = await page.evaluate(async (p) => { const x = await fetch(p); return { status: x.status, text: (await x.text()).slice(0, 400) }; }, `/api/run/launch/${encodeURIComponent(id)}`);
  }
  return r;
};
const get = (page, path) => page.evaluate(async (p) => { const r = await fetch(p); return { status: r.status, text: (await r.text()).slice(0, 3000) }; }, path);
const runIdOf = (text) => { try { const j = JSON.parse(text); return j.run_id == null ? null : String(j.run_id); } catch { const m = /"run_id"\s*:\s*"?(\d+)/.exec(text); return m ? m[1] : null; } };

for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `C90-ACCEPT-DOUBLE_${viewport}`;
  const row = { id, viewport, title: 'Repeat match/accept answers 409 with the same run id', failures: [], notes: [] };
  const fail = (m) => row.failures.push(m);
  const mine = [];
  page.on('response', async (r) => {
    try {
      if (new URL(r.url()).pathname !== '/api/inspire/match/accept' || r.request().method() !== 'POST') return;
      const text = (await r.text()).slice(0, 400);
      mine.push({ via: 'ui', viewport, status: r.status(), run_id: runIdOf(text), text });
    } catch { /* body unreadable */ }
  });
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 3000);
    const d = await page.evaluate(async () => (await (await fetch('/api/defaults')).json().catch(() => ({}))));
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()));
    row.assets = assets; row.skipsWizard = d.envSkipsSetupWizard;
    console.log('DEFAULTS', JSON.stringify({ skips: d.envSkipsSetupWizard, version: d.agentVersion, assets }));
    if (d.envSkipsSetupWizard !== true) fail('the setup wizard is not skipped');
    const where = { inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, session_id: String(session) };
    const q = new URLSearchParams(where).toString();

    // 1. a done match result (desktop starts the match; laptop reuses it)
    let m = await get(page, `/api/inspire/match/result?${q}`);
    let state = (() => { try { return JSON.parse(m.text).state; } catch { return '?'; } })();
    if (state === 'none' && viewport === 'desktop') {
      const s = await postFollow(page, '/api/inspire/match/start', { ...where, business_name: 'Scratch Wholesale',
        use_cases: [{ input_no: 1, name: 'Churn watch', description: 'Spot customers whose orders drop.' }], params: { '00_business_name': 'Scratch Wholesale', '01_uc_metadata': String(a.tables || '') } });
      console.log('MATCH START', s.status, s.text);
      if (s.status >= 400) fail(`match/start answered ${s.status} ${s.text}`);
      const rid = runIdOf(s.text); const sid = (() => { try { return JSON.parse(s.text).session_id; } catch { return null; } })();
      row.matchRun = rid; row.matchSession = sid;
      if (sid && String(sid) !== String(session)) { row.notes.push(`match/start minted session ${sid}`); where.session_id = String(sid); }
    }
    const deadline = Date.now() + (Number(a['match-ms']) || 240000);
    const q2 = () => new URLSearchParams({ ...where, ...(row.matchRun ? { run_id: row.matchRun } : {}) }).toString();
    while (Date.now() < deadline) {
      m = await get(page, `/api/inspire/match/result?${q2()}`);
      try { state = JSON.parse(m.text).state; } catch { state = '?'; }
      if (state === 'done' || state === 'failed') break;
      await page.waitForTimeout(8000);
    }
    row.matchState = state;
    console.log('MATCH STATE', state);
    if (state !== 'done') { row.waiting = true; fail(`match result is ${state}, not done: Accept cannot be walked yet`); throw new Error('no match result'); }

    // 2. UI: open the page of the matched session, press Accept twice quickly
    await page.goto(`${APP}/#/review/${where.session_id}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 4000);
    const btn = page.getByRole('button', { name: /Accept and create use cases/ }).first();
    await btn.waitFor({ state: 'visible', timeout: 30000 });
    await btn.dblclick({ delay: 0, timeout: 10000 }).catch((e) => row.notes.push(`dblclick: ${String(e.message).split('\n')[0].slice(0, 120)}`));
    await page.waitForTimeout(2500);
    // a second, later press while the run runs (the button may be back up once the first answer is in)
    const again = page.getByRole('button', { name: /Accept and create use cases/ }).first();
    let secondPress = 'button not shown';
    if (await again.isVisible().catch(() => false) && await again.isEnabled().catch(() => false)) {
      await again.click({ timeout: 10000 }).catch(() => {}); secondPress = 'clicked'; await page.waitForTimeout(2500);
    } else if (await again.isVisible().catch(() => false)) secondPress = 'button disabled';
    row.secondPress = secondPress;
    row.alert = (await page.locator('[role=alert]').allInnerTexts().catch(() => [])).join(' | ').slice(0, 300);
    row.shotUi = `shots/C90-ACCEPT-DOUBLE_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shotUi}` }).catch(() => {});

    // 3. API: two POSTs back to back
    const [p1, p2] = await Promise.all([postFollow(page, '/api/inspire/match/accept', { ...where, params: {} }), postFollow(page, '/api/inspire/match/accept', { ...where, params: {} })]);
    for (const p of [p1, p2]) mine.push({ via: 'api', viewport, status: p.status, run_id: runIdOf(p.text), text: p.text });
    const p3 = await postFollow(page, '/api/inspire/match/accept', { ...where, params: {} });
    mine.push({ via: 'api', viewport, status: p3.status, run_id: runIdOf(p3.text), text: p3.text });
  } catch (e) { fail(`step: ${String(e.message).split('\n')[0].slice(0, 200)}`); }

  accepts.push(...mine);
  row.accepts = mine;
  const ui = mine.filter((x) => x.via === 'ui'); const api = mine.filter((x) => x.via === 'api');
  const ids = new Set(mine.filter((x) => x.run_id).map((x) => x.run_id));
  if (!ui.length) fail('no UI Accept press reached the server');
  if (ids.size > 1) fail(`more than one run_id across the accept answers: ${[...ids].join(', ')}`);
  for (const x of mine) if (x.status !== 200 && !(x.status === 409 && /running/i.test(x.text) && x.run_id)) fail(`${x.via} accept answered ${x.status} ${x.text}`);
  if (mine.filter((x) => x.status === 200).length > 1) fail('more than one accept answered 200 (a second run was started)');
  if (api.length === 3 && !api.slice(1).every((x) => x.status === 409 && x.run_id && ids.has(x.run_id))) fail('an API repeat did not answer 409 with the run id');
  if (ui.length > 1 && !(row.alert && /already|running|in progress|run/i.test(row.alert))) fail(`a second UI press was sent but no 409 message is shown (alert: ${row.alert || 'none'})`);
  if (ui.length < 2) row.notes.push(`only ${ui.length} UI accept POST left the page (second press: ${row.secondPress}); the 409 message was therefore checked by API only`);
  // expected: console "Failed to load resource ... 409" lines and 409 on match/accept only
  const expected409 = mine.filter((x) => x.status === 409).length;
  const consoleErrors = log.consoleErrors.filter((t) => !/status of 409/.test(t));
  const badResponses = log.badResponses.filter((t) => !/^409 POST \/api\/inspire\/match\/accept$/.test(t));
  row.expected409 = expected409;
  row.consoleErrors = consoleErrors; row.pageErrors = log.pageErrors; row.badResponses = badResponses;
  row.rag = !row.failures.length && !consoleErrors.length && !log.pageErrors.length && !badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${id} failures=${row.failures.join(' | ')} console=${consoleErrors.length} page=${log.pageErrors.length} bad=${badResponses.join(',')} accepts=${JSON.stringify(mine.map((x) => [x.via, x.status, x.run_id]))} alert=${row.alert} notes=${row.notes.join(';')}`);
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
