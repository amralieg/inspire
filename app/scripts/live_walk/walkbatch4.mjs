// c182 batch 4 serverless walk: one step per row id of the NEWWALK-3 list (REQ-1592, 1593, 1594, 1596, 1597, 1598, 1601, 247, 251, 326, 327, 332, 346, 374), each at 1440x900 and 1280x800.
// Run: submit_walk.py --profile my-aws --app <Inspire App URL> walkbatch4.mjs <name> -- [--only REQ-1592,...] [row args]
// Row args: --demo-run R --demo-session S (a two-task demo run that ended FAILED or CANCELED: 1592, 1593, 1596), --spilled-run R --spilled-session S (1594), --live-run R --live-session S (1596),
//   --tpch-session S [--tpch-runs R1,R2,R3] (1598), --newer-session S (1601, --session is the older run on screen), --warehouse ID, --no-model-expected (1597),
//   --mvp-247 / --mvp-251 / --mvp-326 / --mvp-327 / --mvp-332 / --mvp-346 SESSION/USE_CASE_ID (a finished MVP build; --mvp SESSION/USE_CASE_ID is the default), --session-374 S.
// Each step prints `<row id> PASS|FAIL <evidence>`; a missing prerequisite is FAIL "BLOCKED: ...". Shared runner and helpers: batchlib.mjs.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { a, APP, checks, settle, trim, blocked, verdict, appGet, session, runSteps } from './batchlib.mjs';
import { currentToken } from './walklib.mjs';

export const STEPS = [];
const step = (req, fn, o = {}) => STEPS.push({ req, fn, ...o });
const HOST = (process.env.WALK_HOST || '').replace(/\/$/, '');
const body = (page) => page.locator('body').innerText().then((t) => t.replace(/\s+/g, ' '));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const state = { sample: null };
export const BUILT = ['ready', 'ready_with_warnings'];
export const TEMPLATE = /\{\{\s*tasks\./;
export const RUN_SPECIFIC = new Set(['14_session_id', 'inspire_params_ref', '20_readable_tables', '21_metadata_snapshot']);

export async function dbx(path, init = {}) {
  if (!HOST) return { status: 0, json: null, text: 'WALK_HOST unset' };
  const r = await fetch(`${HOST}${path}`, { ...init, headers: { Authorization: `Bearer ${currentToken()}`, ...(init.headers || {}) } });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
}
export async function appPost(path, payload) {
  const r = await fetch(`${APP}${path}`, { method: 'POST', headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload), redirect: 'manual' });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
}

// The tasks of a run with the base parameters Databricks holds for each (what the launch really sent).
export async function tasksOfRun(runId) {
  const r = await dbx(`/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(runId)}`);
  if (r.status !== 200) return { error: `runs/get ${runId} answered ${r.status}`, tasks: [] };
  return { tasks: (r.json.tasks || []).map((t) => ({ key: t.task_key, params: t.notebook_task?.base_parameters || {}, result: t.state?.result_state || '', life: t.state?.life_cycle_state || '' })), state: r.json.state || {} };
}
export const inspireTask = (tasks) => tasks.find((t) => '14_session_id' in t.params) || tasks.find((t) => /inspire/i.test(t.key)) || null;
export const unresolved = (params) => Object.entries(params || {}).filter(([, v]) => TEMPLATE.test(String(v))).map(([k]) => k);
export const sameParams = (before, after) => Object.keys(before).filter((k) => !RUN_SPECIFIC.has(k) && String(before[k]) !== String(after[k] ?? '')).sort();

// SQL as the walk identity over plain fetch: the spilled launch params row of a ref.
export async function spilledOf(inspireDb, ref, warehouse) {
  if (!HOST || !warehouse || !inspireDb || !ref) return null;
  const [cat, sch] = String(inspireDb).split('.');
  if (!cat || !sch) return null;
  const r = await dbx('/api/2.0/sql/statements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ warehouse_id: warehouse, wait_timeout: '30s', statement: `SELECT params FROM \`${cat}\`.\`${sch}\`.\`__inspire_launch_params\` WHERE ref = :ref`, parameters: [{ name: 'ref', value: String(ref), type: 'STRING' }] }) });
  const cell = r.json?.result?.data_array?.[0]?.[0];
  try { return cell ? JSON.parse(cell) : null; } catch { return null; }
}
export const effective = (params, spilled) => ({ ...params, ...(spilled || {}) });

// The launch answer of a press: 200 with a run id, or 202 launch_pending which the page follows until it ends.
export async function pressAgain(page, sid, runId) {
  await page.goto(`${APP}/#/monitor/${sid}/${runId}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const btn = page.getByRole('button', { name: /^(Run again|Try again|Start a new run)$/ }).first();
  if (!(await btn.waitFor({ state: 'visible', timeout: 45000 }).then(() => true, () => false))) return { missing: true, text: trim(await body(page), 200) };
  const isAgain = (r) => r.request().method() === 'POST' && new RegExp(`/api/run/${runId}/again$`).test(new URL(r.url()).pathname);
  const [resp] = await Promise.all([page.waitForResponse(isAgain, { timeout: 120000 }), btn.click()]);
  let status = resp.status(); let json = await resp.json().catch(() => ({}));
  for (let i = 0; i < 40 && status === 202 && json.pending_id; i++) {
    const f = await page.waitForResponse((r) => new URL(r.url()).pathname.startsWith('/api/run/launch/'), { timeout: 30000 }).catch(() => null);
    if (!f) break; status = f.status(); json = await f.json().catch(() => ({})); if (status !== 202) break;
  }
  return { status, json };
}

export async function sessionRuns(sid) {
  const l = await dbx('/api/2.1/jobs/runs/list?limit=25&expand_tasks=false');
  const out = [];
  for (const r of l.json?.runs || []) {
    const t = await tasksOfRun(r.run_id); const it = inspireTask(t.tasks || []);
    if (it && String(it.params['14_session_id']) === String(sid)) out.push({ run_id: String(r.run_id), tasks: t.tasks, state: t.state });
  }
  return out;
}

// ---- Discover launch rows ----
step('REQ-1597', async () => {
  const c = checks(); const d = (await appGet(APP, '/api/defaults')).json || {};
  if (!d.inspireDatabase) return blocked('/api/defaults has no inspireDatabase');
  const sid = `${Date.now()}${Math.floor(Math.random() * 1e6)}`;
  let r = await appPost('/api/demo-data/start', { business_name: 'Walk Sample Co', description: 'a small coffee shop chain with stores, products and daily sales', inspire_database: d.inspireDatabase, session_id: sid });
  for (let i = 0; i < 40 && r.status === 202 && r.json?.pending_id; i++) { await sleep(3000); r = await appGet(APP, `/api/run/launch/${r.json.pending_id}`); }
  if (r.status === 424) {
    const typed = r.json?.code === 'no_chat_model';
    return a['no-model-expected'] ? verdict((c.ok(typed, `424 without code no_chat_model: ${trim(r.text, 120)}`), c), '424 no_chat_model, and --no-model-expected says no model is usable') : { ok: false, evidence: `refused ${typed ? 'with typed 424 no_chat_model' : '424 untyped'} although a model should be usable: ${trim(r.json?.error || r.text, 160)}` };
  }
  c.ok(r.status === 200 && !!r.json?.run_id, `demo-data/start answered ${r.status}: ${trim(r.text, 160)}`);
  if (c.failures.length) return verdict(c, '');
  state.sample = { session: String(r.json.session_id || sid), run: String(r.json.run_id) };
  const end = Date.now() + (Number(a['wait-min']) || 25) * 60000; let gen = null;
  while (Date.now() < end) {
    const run = (await appGet(APP, `/api/run/${state.sample.run}`)).json || {};
    gen = (run.tasks || []).find((t) => /generate/i.test(t.task_key)) || (run.tasks || [])[0] || null;
    if (gen && ['SUCCESS', 'FAILED', 'TIMEDOUT', 'CANCELED'].includes(gen.result_state || '') || ['INTERNAL_ERROR', 'SKIPPED'].includes(gen?.life_cycle_state)) break;
    await sleep(30000);
  }
  c.ok(gen?.result_state === 'SUCCESS', `generate task ended ${gen?.result_state || gen?.life_cycle_state || 'unfinished'}: ${trim(gen?.error || gen?.state_message, 200)}`);
  c.ok(!/No chat model is served/i.test(JSON.stringify(gen || {})), 'run failed with "No chat model is served"');
  return verdict(c, `sample data run ${state.sample.run} generate task SUCCESS`);
});

step('REQ-1592', async ({ page }) => {
  const c = checks(); const run = a['demo-run']; const sid = a['demo-session'];
  if (!run || !sid) return blocked('--demo-run and --demo-session (a two-task demo run that failed or was cancelled) not given');
  const before = await tasksOfRun(run); c.ok(!before.error && before.tasks.length >= 2, before.error || `run ${run} has ${before.tasks.length} task(s), a two-task demo run needs 2`);
  const again = await pressAgain(page, sid, run);
  if (again.missing) return { ok: false, evidence: `no Run again button on Monitor for run ${run}: ${again.text}` };
  c.ok(again.status !== 409, `Run again answered 409: ${trim(again.json?.error, 200)}`); c.ok(again.status === 200 && !!again.json?.run_id, `Run again answered ${again.status}, run_id ${again.json?.run_id || 'none'}`);
  if (again.json?.run_id) {
    const after = await tasksOfRun(again.json.run_id); const it = inspireTask(after.tasks);
    c.ok(!!it, after.error || 'the new run has no inspire task'); c.ok(it && !/generate_demo_data/.test(it.key), `new run launched ${it?.key}`);
    c.ok(it && !unresolved(it.params).length, `unresolved templates in ${it && unresolved(it.params).join(',')}`); c.ok(it && !!String(it.params['00_business_name'] || '').trim(), 'business name empty in the new run');
  }
  return verdict(c, `Run again on ${run} answered 200, new run ${again.json?.run_id}: inspire task, no {{tasks.}} left`);
});

step('REQ-1593', async ({ page }) => {
  const c = checks(); const run = a['demo-run'] || state.sample?.run; const sid = a['demo-session'] || state.sample?.session;
  if (!run || !sid) return blocked('--demo-run and --demo-session (a sample-data Discover run) not given and REQ-1597 made none');
  const t = await tasksOfRun(run); const it = inspireTask(t.tasks); c.ok(!!it, t.error || `run ${run} has no inspire task`);
  const p = it?.params || {};
  c.ok(/^[A-Za-z]{3}$/.test(String(p.currency || '')), `currency param "${p.currency}"`); c.ok(['true', 'false'].includes(String(p.currency_default)), `currency_default param "${p.currency_default}"`);
  let rates = null; try { rates = JSON.parse(String(p.currency_rates || '')); } catch { /* checked below */ } c.ok(!!rates && typeof rates === 'object', `currency_rates param "${trim(p.currency_rates, 60)}"`);
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 3000);
  const t0 = await body(page); const code = String(p.currency || '').toUpperCase();
  const sym = code ? new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((x) => x.type === 'currency')?.value : '';
  c.ok(!!code && (t0.includes(code) || (!!sym && t0.includes(sym))), `Review shows no ${code} amount (code or ${sym})`);
  return verdict(c, `params currency=${code} currency_default=${p.currency_default} currency_rates keys=${Object.keys(rates?.rates || rates || {}).length}; Review shows ${code}`);
});

step('REQ-1594', async ({ page }) => {
  const c = checks(); const run = a['spilled-run']; const sid = a['spilled-session'];
  if (!run || !sid) return blocked('--spilled-run and --spilled-session (a run with inspire_params_ref) not given');
  const d = (await appGet(APP, '/api/defaults')).json || {}; const wh = a.warehouse || d.warehouseId;
  const before = await tasksOfRun(run); const bt = inspireTask(before.tasks); const ref = bt?.params.inspire_params_ref;
  if (!bt || !ref) return { ok: false, evidence: `run ${run} is not a spilled run (no inspire_params_ref on its inspire task)` };
  const again = await pressAgain(page, sid, run);
  if (again.missing) return { ok: false, evidence: `no Run again button on Monitor for run ${run}: ${again.text}` };
  c.ok(again.status === 200 && !!again.json?.run_id, `Run again answered ${again.status}: ${trim(again.json?.error, 160)}`);
  if (!again.json?.run_id) return verdict(c, '');
  const at = inspireTask((await tasksOfRun(again.json.run_id)).tasks); c.ok(!!at, 'the new run has no inspire task');
  const db = bt.params['02_inspire_database'] || d.inspireDatabase;
  const beforeSpilled = await spilledOf(db, ref, wh); const newRef = at?.params.inspire_params_ref;
  const afterSpilled = newRef ? await spilledOf(db, newRef, wh) : null;
  c.ok(!!newRef || (!!beforeSpilled && Object.keys(beforeSpilled).every((k) => k in (at?.params || {}))), 'the new run carries neither inspire_params_ref nor the spilled params inline');
  const diff = sameParams(effective(bt.params, beforeSpilled), effective(at?.params || {}, afterSpilled || (newRef ? null : beforeSpilled)));
  c.ok(!beforeSpilled || !newRef || !!afterSpilled, `the new ref ${newRef} has no readable spilled row`);
  c.ok(!diff.length, `params differ from the spilled run: ${diff.slice(0, 6).join(',')}`);
  return verdict(c, `new run ${again.json.run_id} keeps ref ${newRef ? 'a new ref' : 'inline'}, spilled keys ${Object.keys(beforeSpilled || {}).length}${beforeSpilled ? '' : ' (spilled row unreadable by the walk identity; ref and inline params compared)'}`);
});

step('REQ-1596', async ({ page }) => {
  const c = checks(); const run = a['live-run'] || a['demo-run'] || state.sample?.run; const sid = a['live-session'] || a['demo-session'] || state.sample?.session;
  if (!run || !sid) return blocked('--live-run and --live-session (a live Discover run with several tasks) not given and REQ-1597 made none');
  const info = await appGet(APP, `/api/run/${run}`); c.ok(info.status === 200, `/api/run/${run} ${info.status}`); c.ok((info.json?.tasks || []).length >= 2, `run has ${(info.json?.tasks || []).length} task(s), not multi-task`);
  const out = await appGet(APP, `/api/run/${run}/output`); c.ok(out.status === 200, `/api/run/${run}/output answered ${out.status}: ${trim(out.json?.error || out.text, 160)}`);
  await page.goto(`${APP}/#/monitor/${sid}/${run}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  const t = await body(page); c.ok(!/No run open/i.test(t), 'Monitor shows "No run open"');
  return verdict(c, `Monitor opens run ${run} (${(info.json?.tasks || []).length} tasks), /output 200`);
});

step('REQ-1598', async () => {
  const c = checks(); const sid = a['tpch-session'];
  if (!sid && !a['tpch-runs']) return blocked('--tpch-session (journey.mjs --phase start on samples.tpch with 3 domains) or --tpch-runs not given');
  const runs = a['tpch-runs'] ? await Promise.all(String(a['tpch-runs']).split(',').map(async (id) => ({ run_id: id, ...(await tasksOfRun(id)) }))) : await sessionRuns(sid);
  c.ok(runs.length >= 3, `${runs.length} domain run(s) found, 3 domains were launched`);
  const end = Date.now() + (Number(a['wait-min']) || 40) * 60000;
  const rows = [];
  for (const r of runs) {
    let st = r.state; while (Date.now() < end && !['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED'].includes(st?.life_cycle_state)) { await sleep(30000); st = (await tasksOfRun(r.run_id)).state; }
    rows.push({ id: r.run_id, st: st?.result_state || st?.life_cycle_state || '?', blob: JSON.stringify(inspireTask(r.tasks || [])?.params || {}) });
  }
  for (const r of rows) c.ok(r.st === 'SUCCESS', `domain run ${r.id} ended ${r.st}`);
  c.ok(rows.some((r) => /samples\.tpch\.supplier|procurement/i.test(r.blob)), 'no domain run carries samples.tpch.supplier (Procurement)');
  return verdict(c, `${rows.length} domain runs ${rows.map((r) => `${r.id}:${r.st}`).join(' ')}, Procurement present`);
});

// ---- Review download ----
const needleOf = (name) => { const s = String(name); return [s, s.replace(/&/g, '&amp;'), s.replace(/&/g, '&amp;').replace(/</g, '&lt;')]; };
export const zipText = (file) => { const r = spawnSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nprint("".join(z.read(n).decode("utf8","ignore") for n in z.namelist() if n.endswith(".xml")))', file], { encoding: 'utf8', maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout : ''; };
step('REQ-1601', async ({ page, vp }) => {
  const c = checks(); const sid = a.session; if (!sid) return blocked('--session (the run on screen, older than the newest demo run) not given');
  const d = (await appGet(APP, '/api/defaults')).json || {};
  const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
  const shown = (await appGet(APP, `/api/inspire/results?${q}&session_id=${sid}`)).json?.results || {};
  const ucNames = (shown.use_cases || shown.useCases || []).map((u) => u.Name || u.name).filter(Boolean);
  const other = a['newer-session'] ? (await appGet(APP, `/api/inspire/results?${q}&session_id=${a['newer-session']}`)).json?.results || {} : {};
  const otherNames = (other.use_cases || other.useCases || []).map((u) => u.Name || u.name).filter(Boolean).filter((n) => !ucNames.includes(n));
  c.ok(ucNames.length > 0, `run ${sid} has no use cases to compare the files with`);
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 3000);
  const seen = []; const onReq = (r) => { if (/\/api\/inspire\/(results|value\/totals)/.test(r.url())) seen.push(r.url()); }; page.on('request', onReq);
  const dir = `${a.out || '.'}/dl1601_${vp}`; mkdirSync(dir, { recursive: true });
  const got = [];
  for (const kind of ['xlsx', 'pptx', 'pdf']) {
    await page.locator('[data-run-download] button[aria-haspopup=menu]').first().click({ timeout: 30000 }).catch(() => {});
    const item = page.locator(`[data-run-download-kind=${kind}]`).first();
    if (!(await item.waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false))) { c.ok(false, `no ${kind} item in the Download menu`); continue; }
    const dl = await Promise.all([page.waitForEvent('download', { timeout: 180000 }).catch(() => null), item.click()]).then((x) => x[0]);
    if (!dl) { c.ok(false, `${kind} download did not start: ${trim(await page.locator('[data-run-download] [role=alert]').first().innerText().catch(() => ''), 160)}`); continue; }
    const path = `${dir}/${dl.suggestedFilename()}`; await dl.saveAs(path); got.push({ kind, path, name: dl.suggestedFilename() });
    await page.keyboard.press('Escape').catch(() => {});
  }
  page.off('request', onReq);
  c.ok(seen.every((u) => new URL(u).searchParams.get('session_id') === String(sid)), `requests for another run: ${seen.filter((u) => new URL(u).searchParams.get('session_id') !== String(sid)).join(' ').slice(0, 160)}`);
  for (const f of got) {
    if (f.kind === 'pdf') { c.ok(readFileSync(f.path).subarray(0, 4).toString() === '%PDF', `${f.name} is not a PDF`); continue; }
    const text = zipText(f.path); c.ok(text.length > 0, `${f.name} is not a readable ${f.kind}`);
    c.ok(ucNames.some((n) => needleOf(n).some((s) => text.includes(s))), `${f.name} holds none of run ${sid}'s use cases`);
    c.ok(!otherNames.some((n) => needleOf(n).some((s) => text.includes(s))), `${f.name} holds use cases of the newer run ${a['newer-session']}`);
  }
  c.ok(got.length === 3, `${got.length} of 3 files downloaded (${got.map((f) => f.name).join(', ')})`);
  return verdict(c, `Excel, PowerPoint, PDF for run ${sid} at ${vp}: ${got.map((f) => f.name).join(', ')}; requests only for session ${sid}`);
}, { vps: ['desktop', 'laptop'] });

// ---- MVP build rows ----
export async function mvpRecord(req) {
  const v = String(a[`mvp-${req.replace('REQ-', '')}`] || a.mvp || ''); const [sid, uc] = v.split('/');
  if (!sid || !uc) return { problem: `--mvp-${req.replace('REQ-', '')} SESSION/USE_CASE_ID (a finished MVP build) not given` };
  const d = (await appGet(APP, '/api/defaults')).json || {};
  const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&session_id=${encodeURIComponent(sid)}&use_case_id=${encodeURIComponent(uc)}`;
  const st = (await appGet(APP, `/api/inspire/implement/status?${q}`)).json || {}; const latest = st.latest || {};
  const runId = String(latest.implement_run_id || '');
  const run = runId ? (await appGet(APP, `/api/run/${runId}`)).json || {} : {};
  const out = runId ? (await appGet(APP, `/api/run/${runId}/output`)).json || {} : {};
  const diag = (await appGet(APP, `/api/inspire/implement/diagnostics?${q}`)).json || {};
  const status = String(latest.status || '').toLowerCase();
  return { sid, uc, latest, status, built: BUILT.includes(status), runId, run, blob: JSON.stringify({ st, run, out, diag }), appUrl: String(latest.app_url || '') };
}
const mvpStep = (req, fn) => step(req, async (ctx) => { const m = await mvpRecord(req); return m.problem ? blocked(m.problem) : fn(m, ctx); });
const NOT_TRIGGERED = (why) => ({ ok: false, evidence: `NOT TRIGGERED: ${why}` });

mvpStep('REQ-247', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`); const space = String(m.latest.genie_space_id || '');
  c.ok(!!space, 'the build record has no Genie Agent (genie_space_id)'); c.ok(!/base table|not one of the Genie Agent/i.test(m.blob), 'the build record names a base table error');
  if (space) {
    const g = await dbx(`/api/2.0/genie/spaces/${encodeURIComponent(space)}?include_serialized_space=true`); c.ok(g.status === 200, `genie space ${space} read answered ${g.status}`);
    let s = {}; try { s = JSON.parse(g.json?.serialized_space || '{}'); } catch { /* checked below */ }
    const tables = new Set((s.data_sources?.tables || []).map((t) => String(t.identifier).toLowerCase())); const joins = s.instructions?.join_specs || [];
    c.ok(joins.length > 0, 'the Genie Agent has no join spec to check');
    const stray = joins.flatMap((j) => [j.left?.identifier, j.right?.identifier]).filter(Boolean).filter((i) => !tables.has(String(i).toLowerCase()));
    c.ok(!stray.length, `join spec uses tables that are not the agent's: ${stray.slice(0, 3).join(',')}`);
  }
  return verdict(c, `Genie Agent ${space} built, every join spec table is one of its tables`);
});

mvpStep('REQ-251', async (m, { page }) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`);
  c.ok(!/App-fit[^"]{0,80}(fail|not)|k_max[^"]{0,60}a data value/i.test(m.blob), 'the build record shows an App-fit failure or a k_max placeholder');
  c.ok(/^https:\/\//.test(m.appUrl), 'no published App to read');
  if (m.appUrl) { await page.goto(m.appUrl.replace(/#.*$/, ''), { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 4000); c.ok(!/a data value/i.test(await body(page)), 'the App page shows "a data value"'); }
  return verdict(c, `App-fit passed (status ${m.status}), no "a data value" placeholder`);
});

mvpStep('REQ-326', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} ended ${m.status}, a busy error must not fail it`);
  c.ok(!/"result_state":"FAILED"/.test(JSON.stringify(m.run?.tasks || [])) || m.built, 'a task failed');
  if (!/busy right now|REQUEST_LIMIT_EXCEEDED|TEMPORARILY_UNAVAILABLE|\b429\b|\b503\b/i.test(m.blob)) return NOT_TRIGGERED(`no transient busy (429/503) is visible in build ${m.runId}; inject one on the last Genie round and rebuild`);
  return verdict(c, `a busy error appears in build ${m.runId} and the build ended ${m.status}`);
});

mvpStep('REQ-327', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`); c.ok(!/found no dates/i.test(m.blob), 'the build record says "date filter ... found no dates"');
  c.ok(/^https:\/\//.test(m.appUrl), 'App not published (no app_url)');
  const f = m.appUrl ? await appGet(m.appUrl.replace(/#.*$/, '').replace(/\/$/, ''), '/api/filters') : { status: 0, text: '' };
  return verdict(c, `App published ${m.appUrl ? 'at its URL' : ''}, no "found no dates"; /api/filters ${f.status}${/trip_date/.test(f.text) ? ' lists trip_date' : ''}`);
});

mvpStep('REQ-332', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`); c.ok(m.run?.result_state === 'SUCCESS', `job state ${m.run?.result_state || m.run?.life_cycle_state}`);
  c.ok(!/No module named/i.test(m.blob), 'the build says "No module named ..." (shell_actions)'); c.ok(/^https:\/\//.test(m.appUrl), 'no Agentic App published'); c.ok(!!m.latest.genie_space_id, 'no Genie Agent built');
  return verdict(c, `job SUCCESS, Agentic App and Genie Agent ${m.latest.genie_space_id} built, no missing module`);
});

mvpStep('REQ-346', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`); c.ok(!/a repair tried to change it|could not group by the records/i.test(m.blob), 'the REQ-331 guard refused the repair'); c.ok(/^https:\/\//.test(m.appUrl), 'App not published');
  if (!/GENIE-RULE-METHODS FIRED|repair round|repair/i.test(m.blob)) return NOT_TRIGGERED(`no repair round is visible in build ${m.runId}; the method-only repair did not happen`);
  return verdict(c, `a repair ran in build ${m.runId}, no REQ-331 refusal, App published`);
});

// ---- Discover quality ----
step('REQ-374', async ({ page }) => {
  const c = checks(); const sid = a['session-374'] || a.session; if (!sid) return blocked('--session-374 (Discover on a table where each product has one unitPrice) not given');
  const d = (await appGet(APP, '/api/defaults')).json || {};
  const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&session_id=${encodeURIComponent(sid)}`;
  const list = (await appGet(APP, `/api/inspire/usecases?${q}`)).json; const ucs = Array.isArray(list) ? list : list?.usecases || list?.use_cases || [];
  c.ok(ucs.length > 0, `session ${sid} has no use cases, so nothing was judged`);
  c.ok(!/Set Product Prices by Demand Response/i.test(JSON.stringify(ucs)), 'Discover proposed "Set Product Prices by Demand Response"');
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 3000);
  const t = await body(page); c.ok(!/Set Product Prices by Demand Response/i.test(t), 'Review lists "Set Product Prices by Demand Response"'); c.ok(!/Too few groups hold at least the minimum rows/i.test(t), 'Review blames the row scope');
  return verdict(c, `${ucs.length} use cases, no Demand Response pricing case, no row-scope blame`);
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await runSteps(STEPS, { name: 'batch4' });
