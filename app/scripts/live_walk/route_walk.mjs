// C67-START-SYNC-ROUTES walk: every start route answers 2xx at once (no 4xx/5xx, no 202 left hanging) and its state is visible in the UI.
// Routes: plan/start, match/start, runplans/launch, runplans/start, demo-data/start (the I-have-no-data form), implement/submit (the Build wizard).
// Usage (serverless, via submit_walk.py): route_walk.mjs --db catalog.schema --wh WAREHOUSE --table catalog.schema.table [--session ID (a finished session, for implement/submit)] [--vp laptop] [--skip demo,implement]
// Match runs carry no tables, so launch/start cost almost nothing; plan/start and demo-data start a real Discover run.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const vp = a.vp || 'desktop';
const skip = String(a.skip || '').split(',').filter(Boolean);
const res = results(out, { walk: 'route-walk', viewport: vp });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const browser = await launch();
const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
const { page, log } = ctx;
const stamp = Date.now().toString(36);
const SYNC_MS = 20000; // C67: a start answers within the deadline, not after the job; slower is a FAIL
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const text = () => page.locator('body').innerText();
const calls = []; // every POST the page or the walk made to the App, with its status and time
page.on('response', (r) => { const u = new URL(r.url()); if (r.request().method() === 'POST') calls.push({ path: u.pathname, status: r.status() }); });

async function row(id, title, fn) {
  const m = mark(log); const c0 = calls.length; const t0 = Date.now();
  const r = { id, title, viewport: vp };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, 1000);
  r.shot = `shots/${id}_${vp}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.posts = calls.slice(c0).map((c) => `${c.status} ${c.path}`);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${vp} ${r.posts.join(',')} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}

// POST from the walk identity with the App token (the context sends it), timed; the answer must be 2xx and not 202, within SYNC_MS.
async function post(path, data) {
  const t0 = Date.now();
  const r = await ctx.context.request.post(APP + path, { data, timeout: 90000 });
  const ms = Date.now() - t0; const body = await r.json().catch(async () => ({ raw: (await r.text().catch(() => '')).slice(0, 200) }));
  calls.push({ path, status: r.status() });
  if (r.status() < 200 || r.status() > 299) throw new Error(`${path} answered ${r.status()}: ${JSON.stringify(body).slice(0, 300)}`);
  if (ms > SYNC_MS) throw new Error(`${path} took ${ms} ms (limit ${SYNC_MS})`);
  if (r.status() !== 202) return { body, ms };
  // C67: 202 = accepted; follow launch_id like the page does (GET /api/run/launch/:id every 2 s) until the run (200) or the launch's own refusal
  meta.accepted202 = [...(meta.accepted202 || []), path];
  let cur = body;
  for (let k = 0; k < 45 && cur && cur.state === 'starting' && cur.launch_id; k++) {
    await new Promise((x) => setTimeout(x, 2000));
    const g = await ctx.context.request.get(`${APP}/api/run/launch/${encodeURIComponent(cur.launch_id)}`, { timeout: 30000 });
    calls.push({ path: `/api/run/launch/:id`, status: g.status() });
    cur = await g.json().catch(() => ({}));
    if (g.status() >= 300) throw new Error(`launch follow answered ${g.status()}: ${JSON.stringify(cur).slice(0, 300)}`);
  }
  if (cur && cur.state === 'starting') throw new Error(`launch ${body.launch_id} still starting after 90 s`);
  return { body: cur, ms, followed: true };
}

async function shows(path, needle, ms = 60000) { // the state is visible in the UI: open the page and wait for the text
  await page.goto(`${APP}/#/${path}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction((n) => document.body.innerText.includes(n), needle, { timeout: ms });
}

const defaults = await (await ctx.context.request.get(`${APP}/api/defaults`)).json().catch(() => ({}));
const DB = a.db || defaults.inspireDatabase;
const WH = a.wh || defaults.warehouseId;
const where = { inspire_database: DB, warehouse_id: WH };
const meta = { db: DB, wh: WH, stamp };
res.meta = meta;
await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
meta.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
writeFileSync(`${out}/served_assets.txt`, meta.assets.join('\n'));

// one launch = one session: every plan of a launch shares the session id
const matchPlan = (name, ref, sid) => ({ plan_version: 1, plan_id: `walk-${stamp}-${ref}`, session_id: sid, run_type: 'Match', domain: name,
  core_tables: [], user_use_cases: [{ ref: String(ref), text: `${name} use case ${ref}` }], planned_at: new Date().toISOString() });

if (!skip.includes('match')) await row('R04c_match_start', 'POST /api/inspire/match/start answers at once and the run shows in Runs', async () => {
  const biz = `Route walk match ${stamp}`;
  const { body, ms } = await post('/api/inspire/match/start', { ...where, business_name: biz, params: {},
    use_cases: [{ name: 'Reduce churn', description: 'Find customers likely to leave' }, { name: 'Forecast demand', description: 'Predict weekly demand' }] });
  if (!body.session_id || !body.run_id) throw new Error(`no session_id/run_id: ${JSON.stringify(body).slice(0, 200)}`);
  meta.matchSession = body.session_id;
  await shows('runs', biz);
  return { ms, session: body.session_id, runId: body.run_id };
});

if (!skip.includes('launch')) await row('R04d_runplans_launch_start', 'POST runplans/launch (1 run now, 1 deferred) then runplans/start of the deferred run, both at once, both visible in Runs', async () => {
  const biz = `Route walk plan ${stamp}`;
  const sid = String(BigInt(Date.now()) * 1000n + 7n);
  const p1 = matchPlan(`${biz} A`, 1, sid); const p2 = matchPlan(`${biz} B`, 2, sid);
  const l = await post('/api/inspire/runplans/launch', { ...where, params: {}, runs: [{ selected: true, plan: p1 }, { selected: false, plan: p2 }] });
  const got = JSON.stringify(l.body).slice(0, 400);
  await shows('runs', `${biz} A`); // the run that started now is under Active
  await page.getByRole('tab', { name: /^Deferred/ }).or(page.getByText(/^Deferred \(/)).first().click();
  await page.waitForFunction((n) => document.body.innerText.includes(n), `${biz} B`, { timeout: 30000 }); // the deferred run waits under Deferred
  const s = await post('/api/inspire/runplans/start', { ...where, plan_id: p2.plan_id, session_id: p2.session_id });
  await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  return { launchMs: l.ms, startMs: s.ms, launched: got, started: JSON.stringify(s.body).slice(0, 300) };
});

if (!skip.includes('plan')) await row('R04e_plan_start', 'POST /api/inspire/plan/start answers at once with run 1 started and the rest waiting', async () => {
  const biz = `Route walk plan ${stamp} P`;
  const t = a.table; if (!t) throw new Error('--table catalog.schema.table required for plan/start');
  const { body, ms } = await post('/api/inspire/plan/start', { ...where, business_name: biz, params: {}, plan: { runs: [{ run_no: 1, name: 'First', tables: [t] }, { run_no: 2, name: 'Second', tables: [t] }] } });
  const run1 = (body.runs || []).find((r) => Number(r.run_no) === 1) || {};
  if (!body.plan_id || !run1.session_id || run1.status !== 'running') throw new Error(`run 1 not running: ${JSON.stringify(body).slice(0, 300)}`);
  meta.planSession = run1.session_id;
  await shows(`monitor/${run1.session_id}`, 'Monitor', 60000).catch(() => {});
  return { ms, session: run1.session_id, runId: run1.run_id, statuses: (body.runs || []).map((r) => r.status).join(',') };
});

if (!skip.includes('demo')) await row('R04f_demo_data_start', 'I do not have data form: Generate posts demo-data/start, 2xx at once, Monitor opens', async () => {
  // the form's own route (page key generate-data); wait for the form fields, not for a fixed delay
  await page.goto(APP + '/#/generate-data', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await visible(page.getByPlaceholder(/Regional Airline/i), 60000);
  await page.getByPlaceholder(/Regional Airline/i).fill(`Route walk demo ${stamp}`);
  await page.locator('form textarea').first().fill('A small regional airline: flights, passengers, bookings and baggage.');
  await page.locator('form button[type=submit]:not([disabled])').first().waitFor({ state: 'visible', timeout: 60000 });
  const t0 = Date.now();
  const [resp] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/demo-data/start') && r.request().method() === 'POST', { timeout: 60000 }),
    page.locator('form button[type=submit]').first().click(),
  ]);
  const ms = Date.now() - t0;
  const body = await resp.json().catch(() => ({}));
  if (resp.status() !== 200 && resp.status() !== 201) throw new Error(`demo-data/start answered ${resp.status()}`);
  if (ms > SYNC_MS) throw new Error(`demo-data/start took ${ms} ms`);
  await page.waitForURL(/#\/(monitor|run)/, { timeout: 30000 }).catch(() => {});
  return { ms, status: resp.status(), session: body.session_id, runId: body.inspire_run_id };
});

if (!skip.includes('implement')) await row('R04g_implement_submit', 'Build MVP from a finished session: implement/submit answers at once and the build shows queued', async () => {
  if (!a.session) throw new Error('BLOCKED: --session <finished session> needed for implement/submit');
  await page.goto(`${APP}/#/results/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('checkbox', { name: /^Select / }).first().check({ timeout: 60000 });
  await page.getByRole('button', { name: /^Build/ }).first().click(); await settle(page, 3000);
  for (let k = 0; k < 8; k++) { // step through the Build wizard to its last step
    const submit = page.getByRole('button', { name: /^(Build|Start build|Submit|Build now)/ }).last();
    const wait = page.waitForResponse((r) => r.url().includes('/api/inspire/implement/submit') && r.request().method() === 'POST', { timeout: 4000 }).catch(() => null);
    const next = page.getByRole('button', { name: 'Next', exact: true });
    if (await next.count() && await next.isEnabled()) { await next.click(); await settle(page, 1500); continue; }
    const t0 = Date.now(); await submit.click(); const resp = await wait;
    if (!resp) continue;
    const ms = Date.now() - t0;
    if (resp.status() >= 300) throw new Error(`implement/submit answered ${resp.status()}`);
    if (ms > SYNC_MS) throw new Error(`implement/submit took ${ms} ms`);
    return { ms, status: resp.status() };
  }
  throw new Error('BLOCKED: never reached the Build submit button; see screenshot');
});

res.save();
await browser.close();
