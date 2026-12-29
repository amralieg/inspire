import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { a, APP, checks, settle, trim, blocked, verdict, appGet, session, runSteps } from './batchlib.mjs';
import { currentToken } from './walklib.mjs';
import { plural } from '../../frontend/src/lib/plural.js';

export const STEPS = [];
const step = (req, fn, o = {}) => STEPS.push({ req, fn, ...o });
const HOST = (process.env.WALK_HOST || '').replace(/\/$/, '');
const body = (page) => page.locator('body').innerText().then((t) => t.replace(/\s+/g, ' '));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const state = { sample: null };
const { appExperienceOf } = createRequire(import.meta.url)('../../backend/lib/inspireImplement.js');
export const PAY_PER_TOKEN_DISABLED = (/^PAY_PER_TOKEN_DISABLED = "([^"]+)"/m.exec(readFileSync(new URL('../../inspire_lib.py', import.meta.url), 'utf8')) || [])[1] || '';
export const payPerTokenChat = (eps) => (eps || []).filter((e) => /^databricks-/.test(String(e?.name || '')) && /chat|completions/i.test(String(e?.task || ''))).map((e) => e.name);
export const enforcedRefusal = (status, text) => status >= 400 && status < 500 && !!PAY_PER_TOKEN_DISABLED && String(text || '').includes(PAY_PER_TOKEN_DISABLED);
export const parsed = (v) => { if (typeof v !== 'string') return v && typeof v === 'object' ? v : {}; try { return JSON.parse(v) || {}; } catch { return {}; } };
export const experienceOf = (latest) => appExperienceOf(parsed(latest?.spec_json));
export const appFit = (app, uc) => {
  const mine = (app?.pages || []).filter((p) => norm(p.use_case_id || '') === norm(uc));
  if (!mine.length) return { ok: false, why: `the published App serves no page for use case ${uc} (${plural((app?.pages || []).length, "page")})` };
  const aside = mine.filter((p) => p.set_aside);
  return aside.length ? { ok: false, why: `the App set page ${aside[0].id} aside, so page.json failed App-fit: ${trim(String(aside[0].set_aside), 160)}` } : { ok: true, pages: mine.map((p) => p.id) };
};
const BUSY_ROUND = /\bbusy\b.*\bruns again\b/i;
export const busyRetries = (steps) => {
  const rows = (steps || []).map((s, i) => { const rj = parsed(s.result_json); return { i, at: String(s.last_updated || ''), phase: String(rj.phase || s.step_name || ''), round: Number(rj.round), msg: String(s.message || ''), status: String(s.status || '') }; })
    .filter((r) => r.phase && Number.isFinite(r.round) && r.round > 0).sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : x.i - y.i));
  return rows.map((b, k) => ({ b, k })).filter(({ b }) => BUSY_ROUND.test(b.msg)).map(({ b, k }) => {
    const same = rows.filter((r) => r.phase === b.phase); const after = rows.slice(k + 1).filter((r) => r.phase === b.phase && r.round === b.round && !BUSY_ROUND.test(r.msg));
    return { phase: b.phase, round: b.round, last: b.round === Math.max(...same.map((r) => r.round)), retried: after.length > 0, ended: after.length ? after[after.length - 1].status : '' };
  });
};
export const BUILT = ['ready', 'ready_with_warnings'];
export const TEMPLATE = /\{\{\s*tasks\./;
export const RUN_SPECIFIC = new Set(['14_session_id', 'inspire_params_ref', '20_readable_tables', '21_metadata_snapshot']);

export async function dbx(path, init = {}) {
  if (!HOST) return { status: 0, json: null, text: 'WALK_HOST unset' };
  const r = await fetch(`${HOST}${path}`, { ...init, headers: { Authorization: `Bearer ${currentToken()}`, ...(init.headers || {}) } });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text };
}
export async function appPost(path, payload) {
  const r = await fetch(`${APP}${path}`, { method: 'POST', headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload), redirect: 'manual' });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { json = null; }
  return { status: r.status, json, text };
}

export async function tasksOfRun(runId) {
  const r = await dbx(`/api/2.1/jobs/runs/get?run_id=${encodeURIComponent(runId)}`);
  if (r.status !== 200) return { error: `runs/get ${runId} answered ${r.status}`, tasks: [] };
  return { tasks: (r.json.tasks || []).map((t) => ({ key: t.task_key, params: t.notebook_task?.base_parameters || {}, result: t.state?.result_state || '', life: t.state?.life_cycle_state || '' })), state: r.json.state || {} };
}
export const inspireTask = (tasks) => tasks.find((t) => '14_session_id' in t.params) || tasks.find((t) => /inspire/i.test(t.key)) || null;
export const unresolved = (params) => Object.entries(params || {}).filter(([, v]) => TEMPLATE.test(String(v))).map(([k]) => k);
export const sameParams = (before, after) => Object.keys(before).filter((k) => !RUN_SPECIFIC.has(k) && String(before[k]) !== String(after[k] ?? '')).sort();

export async function spilledOf(inspireDb, ref, warehouse) {
  if (!HOST || !warehouse || !inspireDb || !ref) return null;
  const [cat, sch] = String(inspireDb).split('.');
  if (!cat || !sch) return null;
  const r = await dbx('/api/2.0/sql/statements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ warehouse_id: warehouse, wait_timeout: '30s', statement: `SELECT params FROM \`${cat}\`.\`${sch}\`.\`__inspire_launch_params\` WHERE ref = :ref`, parameters: [{ name: 'ref', value: String(ref), type: 'STRING' }] }) });
  const cell = r.json?.result?.data_array?.[0]?.[0];
  try { return cell ? JSON.parse(cell) : null; } catch { return null; }
}
export const effective = (params, spilled) => ({ ...params, ...(spilled || {}) });

export async function pressAgain(page, sid, runId) {
  await page.goto(`${APP}/#/monitor/${sid}/${runId}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const btn = page.getByRole('button', { name: /^(Run again|Try again|Start a new run)$/ }).first();
  if (!(await btn.waitFor({ state: 'visible', timeout: 45000 }).then(() => true, () => false))) return { missing: true, text: trim(await body(page), 200) };
  const isAgain = (r) => r.request().method() === 'POST' && new RegExp(`/api/run/${runId}/again$`).test(new URL(r.url()).pathname);
  const launches = [];
  const onResp = async (r) => { if (new URL(r.url()).pathname.startsWith('/api/run/launch/')) launches.push({ status: r.status(), json: await r.json().catch(() => ({})) }); };
  page.on('response', onResp);
  const [resp] = await Promise.all([page.waitForResponse(isAgain, { timeout: 120000 }), btn.click()]);
  let status = resp.status(); let json = await resp.json().catch(() => ({}));
  for (let i = 0; i < 80 && status === 202 && json.pending_id; i++) {
    const f = launches.shift();
    if (!f) { await sleep(1500); continue; }
    status = f.status; json = f.json;
  }
  page.off('response', onResp);
  return { status, json };
}

export const amountShown = (text, code, sym) => {
  const alts = [code, sym].filter(Boolean).map((x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  if (!alts) return false;
  return new RegExp(`(?:(?:${alts})\\s?\\d[\\d,.]*|\\d[\\d,.]*\\s?(?:${alts})(?![A-Za-z]))`).test(String(text));
};
export const findDeep = (obj, pred, depth = 0) => {
  if (!obj || typeof obj !== 'object' || depth > 12) return null;
  if (pred(obj)) return obj;
  for (const v of Object.values(obj)) { const r = findDeep(v, pred, depth + 1); if (r) return r; }
  return null;
};
export const norm = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '');
export const SAFE_ID = /^[A-Za-z0-9_`.-]+$/;
export const pricingByDemand = (t) => /pric/i.test(t) && /demand/i.test(t);
export const RETRY = /retr(y|ied|ying)|attempt\s*[2-9]|back-?off/i;
export const BUSY = /busy right now|REQUEST_LIMIT_EXCEEDED|TEMPORARILY_UNAVAILABLE|"(?:status|status_code|http_status|code)"\s*:\s*"?(?:429|503)\b|\bHTTP\s*(?:429|503)\b/i;
export const pdfText = (file) => {
  const code = 'import sys,re,zlib\nd=open(sys.argv[1],"rb").read()\nout=[]\nfor m in re.finditer(rb"stream\\r?\\n(.*?)\\r?\\nendstream",d,re.S):\n  b=m.group(1)\n  try: b=zlib.decompress(b)\n  except Exception: pass\n  for t in re.findall(rb"\\(((?:\\\\.|[^\\\\)])*)\\)\\s*Tj|\\[((?:[^\\]])*)\\]\\s*TJ",b):\n    out.append(t[0] or b"".join(re.findall(rb"\\(((?:\\\\.|[^\\\\)])*)\\)",t[1])))\nprint(b" ".join(out).decode("latin-1"))';
  const r = spawnSync('python3', ['-I', '-c', code, file], { encoding: 'utf8', maxBuffer: 1 << 28 });
  return r.status === 0 ? r.stdout : '';
};

export async function sessionRuns(sid) {
  const l = await dbx('/api/2.1/jobs/runs/list?limit=25&expand_tasks=false');
  const out = [];
  for (const r of l.json?.runs || []) {
    const t = await tasksOfRun(r.run_id); const it = inspireTask(t.tasks || []);
    if (it && String(it.params['14_session_id']) === String(sid)) out.push({ run_id: String(r.run_id), tasks: t.tasks, state: t.state });
  }
  return out;
}

step('REQ-1597', async () => {
  const c = checks(); const d = (await appGet(APP, '/api/defaults')).json || {};
  if (!d.inspireDatabase) return blocked('/api/defaults has no inspireDatabase');
  const gw = await dbx('/ai-gateway/anthropic/v1/models');
  const gwIds = (gw.json?.data || []).map((m) => m?.id).filter(Boolean);
  const ma = d.modelAccess || {};
  const ppt = a['ppt-endpoint'] ? [String(a['ppt-endpoint'])] : payPerTokenChat((await dbx('/api/2.0/serving-endpoints')).json?.endpoints);
  c.ok(!!PAY_PER_TOKEN_DISABLED, 'the agent reason PAY_PER_TOKEN_DISABLED could not be read from inspire_lib.py');
  c.ok(ppt.length > 0, 'the workspace lists no pay-per-token (databricks-) chat endpoint, so Unity Gateway enforcement cannot be probed; pass --ppt-endpoint');
  const probe = ppt.length ? await dbx(`/serving-endpoints/${encodeURIComponent(ppt[0])}/invocations`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: 'ping' }], max_tokens: 1 }) }) : { status: 0, text: '' };
  if (ppt.length) c.ok(enforcedRefusal(probe.status, probe.text), `pay-per-token endpoint ${ppt[0]} answered ${probe.status} without "${PAY_PER_TOKEN_DISABLED}", so this workspace is not Unity Gateway-enforced: ${trim(probe.text, 160)}`);
  if (!a['no-model-expected']) {
    c.ok(gw.status === 200 && gwIds.length > 0, `the workspace lists no Unity Gateway models (gateway answered ${gw.status}), so a PASS here proves nothing about a gateway-enforced workspace`);
    c.ok(ma.state === 'checked' && ma.callable === true && !ma.blocked, `App model check is not callable: ${trim(JSON.stringify(ma), 160)}`);
  }
  if (c.failures.length) return verdict(c, '');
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
  return verdict(c, `sample data run ${state.sample.run} generate task SUCCESS on a Unity Gateway-enforced workspace (${ppt[0]} refused ${probe.status} "${PAY_PER_TOKEN_DISABLED}") listing ${plural(gwIds.length, "gateway model")} (${trim(gwIds.slice(0, 3).join(','), 80)}), model check callable`);
}, { vps: ['desktop'] });

step('REQ-1592', async ({ page }) => {
  const c = checks(); const run = a['demo-run']; const sid = a['demo-session'];
  if (!run || !sid) return blocked('--demo-run and --demo-session (a two-task demo run that failed or was cancelled) not given');
  const before = await tasksOfRun(run); c.ok(!before.error && before.tasks.length >= 2, before.error || `run ${run} has ${plural(before.tasks.length, "task")}, a two-task demo run needs 2`);
  const again = await pressAgain(page, sid, run);
  if (again.missing) return { ok: false, evidence: `no Run again button on Monitor for run ${run}: ${again.text}` };
  c.ok(again.status !== 409, `Run again answered 409: ${trim(again.json?.error, 200)}`); c.ok(again.status === 200 && !!again.json?.run_id, `Run again answered ${again.status}, run_id ${again.json?.run_id || 'none'}`);
  if (again.json?.run_id) {
    const after = await tasksOfRun(again.json.run_id); const it = inspireTask(after.tasks);
    c.ok(!!it, after.error || 'the new run has no inspire task'); c.ok(it && !/generate_demo_data/.test(it.key), `new run launched ${it?.key}`);
    c.ok(it && !unresolved(it.params).length, `unresolved templates in ${it && unresolved(it.params).join(',')}`); c.ok(it && !!String(it.params['00_business_name'] || '').trim(), 'business name empty in the new run');
  }
  return verdict(c, `Run again on ${run} answered 200, new run ${again.json?.run_id}: inspire task, no {{tasks.}} left`);
}, { vps: ['desktop'] });

step('REQ-1593', async ({ page }) => {
  const c = checks(); const run = a['sample-run'] || state.sample?.run; const sid = a['sample-session'] || state.sample?.session;
  if (!run || !sid) return blocked('--sample-run and --sample-session (a finished sample-data Discover run) not given and REQ-1597 made none');
  const t = await tasksOfRun(run); const it = inspireTask(t.tasks); c.ok(!!it, t.error || `run ${run} has no inspire task`);
  c.ok(t.state?.result_state === 'SUCCESS', `sample run ${run} ended ${t.state?.result_state || t.state?.life_cycle_state}, a run without results shows no values`);
  const p = it?.params || {};
  c.ok(/^[A-Za-z]{3}$/.test(String(p.currency || '')), `currency param "${p.currency}"`); c.ok(['true', 'false'].includes(String(p.currency_default)), `currency_default param "${p.currency_default}"`);
  let rates = null; try { rates = JSON.parse(String(p.currency_rates || '')); } catch { rates = null; }
  const rateMap = rates?.rates || rates || {};
  c.ok(!!rates && typeof rates === 'object' && Object.keys(rateMap).length > 0, `currency_rates param is empty or not JSON: "${trim(p.currency_rates, 60)}"`);
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 3000);
  const t0 = await body(page); const code = String(p.currency || '').toUpperCase();
  const sym = /^[A-Z]{3}$/.test(code) ? new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((x) => x.type === 'currency')?.value : '';
  c.ok(amountShown(t0, code, sym), `Review shows no amount next to ${code} or ${sym}`);
  return verdict(c, `run ${run} SUCCESS, params currency=${code} currency_default=${p.currency_default} currency_rates ${plural(Object.keys(rateMap).length, "rate")}; Review shows an amount in ${code}`);
});

step('REQ-1594', async ({ page }) => {
  const c = checks(); const run = a['spilled-run']; const sid = a['spilled-session'];
  if (!run || !sid) return blocked('--spilled-run and --spilled-session (a run with inspire_params_ref) not given');
  const d = (await appGet(APP, '/api/defaults')).json || {}; const wh = a.warehouse || d.warehouseId;
  if (!wh) return blocked('no --warehouse and /api/defaults has no warehouseId, so the spilled params cannot be read');
  const before = await tasksOfRun(run); const bt = inspireTask(before.tasks); const ref = bt?.params.inspire_params_ref;
  if (!bt || !ref) return { ok: false, evidence: `run ${run} is not a spilled run (no inspire_params_ref on its inspire task)` };
  const db = bt.params['02_inspire_database'] || d.inspireDatabase;
  const beforeSpilled = await spilledOf(db, ref, wh);
  if (!beforeSpilled || !Object.keys(beforeSpilled).length) return blocked(`the spilled params row of ref ${ref} in ${db} cannot be read with the walk identity, so the launch cannot be compared`);
  const again = await pressAgain(page, sid, run);
  if (again.missing) return { ok: false, evidence: `no Run again button on Monitor for run ${run}: ${again.text}` };
  c.ok(again.status === 200 && !!again.json?.run_id, `Run again answered ${again.status}: ${trim(again.json?.error, 160)}`);
  if (!again.json?.run_id) return verdict(c, '');
  const newId = String(again.json.run_id);
  const at = inspireTask((await tasksOfRun(newId)).tasks); c.ok(!!at, 'the new run has no inspire task');
  const newRef = at?.params.inspire_params_ref;
  const afterSpilled = newRef ? await spilledOf(db, newRef, wh) : null;
  c.ok(!!newRef || Object.keys(beforeSpilled).every((k) => k in (at?.params || {})), 'the new run carries neither inspire_params_ref nor the spilled params inline');
  c.ok(!newRef || (!!afterSpilled && Object.keys(afterSpilled).length > 0), `the new ref ${newRef} has no readable spilled row`);
  const diff = sameParams(effective(bt.params, beforeSpilled), effective(at?.params || {}, newRef ? afterSpilled : null));
  c.ok(!diff.length, `params differ from the spilled run: ${diff.slice(0, 6).join(',')}`);
  const end = Date.now() + 8 * 60000; let st = {};
  while (Date.now() < end) { st = (await tasksOfRun(newId)).state || {}; if (['RUNNING', 'TERMINATED', 'INTERNAL_ERROR', 'SKIPPED'].includes(st.life_cycle_state)) break; await sleep(10000); }
  c.ok(['RUNNING', 'TERMINATED'].includes(st.life_cycle_state) && !['FAILED', 'CANCELED', 'TIMEDOUT'].includes(st.result_state || ''), `new run ${newId} is ${st.life_cycle_state || 'unknown'} ${st.result_state || ''}, it must start and not fail`);
  return verdict(c, `new run ${newId} ${st.life_cycle_state} ${st.result_state || ''}, ${newRef ? 'new ref' : 'inline'} params equal the ${plural(Object.keys(beforeSpilled).length, "spilled key")} of ref ${ref}`);
}, { vps: ['desktop'] });

step('REQ-1596', async ({ page }) => {
  const c = checks(); const run = a['live-run'] || state.sample?.run; const sid = a['live-session'] || state.sample?.session;
  if (!run || !sid) return blocked('--live-run and --live-session (a live Discover run with several tasks) not given and REQ-1597 made none');
  const info = await appGet(APP, `/api/run/${run}`); const tasks = info.json?.tasks || [];
  c.ok(info.status === 200, `/api/run/${run} ${info.status}`); c.ok(tasks.length >= 2, `run has ${plural(tasks.length, "task")}, not multi-task`);
  const rs = info.json?.result_state || ''; c.ok(!['FAILED', 'CANCELED', 'TIMEDOUT'].includes(rs), `run ${run} ended ${rs}, a failed run is not a live run`);
  const out = await appGet(APP, `/api/run/${run}/output`); c.ok(out.status === 200, `/api/run/${run}/output answered ${out.status}: ${trim(out.json?.error || out.text, 160)}`);
  c.ok(!!out.json && Object.keys(out.json).length > 0, '/output answered with an empty body');
  await page.goto(`${APP}/#/monitor/${sid}/${run}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  const t = await body(page); c.ok(!/No run open/i.test(t), 'Monitor shows "No run open"');
  const keys = tasks.map((x) => x.task_key).filter(Boolean);
  const keyShown = keys.filter((k) => t.includes(k) || t.toLowerCase().includes(String(k).replace(/_/g, ' ').toLowerCase()));
  c.ok(keyShown.length > 0, `Monitor shows none of the run's task names (${trim(keys.join(','), 80)}), so the run output is not rendered`);
  return verdict(c, `Monitor renders run ${run} (${tasks.length} tasks, state ${info.json?.life_cycle_state}/${rs || 'live'}, shows ${plural(keyShown.length, "task name")}), /output 200 with content`);
});

step('REQ-1598', async () => {
  const c = checks(); const sid = a['tpch-session'];
  if (!sid && !a['tpch-runs']) return blocked('--tpch-session (journey.mjs --phase start on samples.tpch with 3 domains) or --tpch-runs not given');
  const runs = a['tpch-runs'] ? await Promise.all(String(a['tpch-runs']).split(',').map(async (id) => ({ run_id: id, ...(await tasksOfRun(id)) }))) : await sessionRuns(sid);
  c.ok(runs.length >= 3, `${plural(runs.length, "domain run")} found, 3 domains were launched`);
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

const needleOf = (name) => { const s = String(name); return [s, s.replace(/&/g, '&amp;'), s.replace(/&/g, '&amp;').replace(/</g, '&lt;')]; };
export const zipText = (file) => { const r = spawnSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nprint("".join(z.read(n).decode("utf8","ignore") for n in z.namelist() if n.endswith(".xml")))', file], { encoding: 'utf8', maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout : ''; };
step('REQ-1601', async ({ page, vp }) => {
  const c = checks(); const sid = a.session; if (!sid || !a['newer-session']) return blocked('--session (the run on screen) and --newer-session (a newer run with other use cases) are both required');
  const d = (await appGet(APP, '/api/defaults')).json || {};
  const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
  const shown = (await appGet(APP, `/api/inspire/results?${q}&session_id=${sid}`)).json?.results || {};
  const ucNames = (shown.use_cases || shown.useCases || []).map((u) => u.Name || u.name).filter(Boolean);
  const other = a['newer-session'] ? (await appGet(APP, `/api/inspire/results?${q}&session_id=${a['newer-session']}`)).json?.results || {} : {};
  const otherNames = (other.use_cases || other.useCases || []).map((u) => u.Name || u.name).filter(Boolean).filter((n) => !ucNames.includes(n));
  c.ok(ucNames.length > 0, `run ${sid} has no use cases to compare the files with`); c.ok(otherNames.length > 0, `newer run ${a['newer-session']} has no use case that run ${sid} lacks, so the not-the-newest check is empty`);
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
    if (f.kind === 'pdf') {
      c.ok(readFileSync(f.path).subarray(0, 4).toString() === '%PDF', `${f.name} is not a PDF`);
      const pt = norm(pdfText(f.path)); c.ok(pt.length > 0, `${f.name} has no readable text`);
      c.ok(ucNames.some((n) => pt.includes(norm(n))), `${f.name} holds none of run ${sid}'s use cases`);
      c.ok(!otherNames.some((n) => pt.includes(norm(n))), `${f.name} holds use cases of the newer run ${a['newer-session']}`);
      continue;
    }
    const text = zipText(f.path); c.ok(text.length > 0, `${f.name} is not a readable ${f.kind}`);
    c.ok(ucNames.some((n) => needleOf(n).some((s) => text.includes(s))), `${f.name} holds none of run ${sid}'s use cases`);
    c.ok(!otherNames.some((n) => needleOf(n).some((s) => text.includes(s))), `${f.name} holds use cases of the newer run ${a['newer-session']}`);
  }
  c.ok(got.length === 3, `${got.length} of 3 files downloaded (${got.map((f) => f.name).join(', ')})`);
  return verdict(c, `Excel, PowerPoint, PDF for run ${sid} at ${vp}: ${got.map((f) => f.name).join(', ')}; requests only for session ${sid}`);
}, { vps: ['desktop', 'laptop'] });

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
  return { sid, uc, latest, st, diag, out, status, built: BUILT.includes(status), runId, run, blob: JSON.stringify({ st, run, out, diag }), appUrl: String(latest.app_url || '') };
}
const mvpStep = (req, fn) => step(req, async (ctx) => { const m = await mvpRecord(req); return m.problem ? blocked(m.problem) : fn(m, ctx); });
const NOT_TRIGGERED = (why) => ({ ok: false, evidence: `NOT TRIGGERED: ${why}` });

mvpStep('REQ-247', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`); const space = String(m.latest.genie_space_id || '');
  c.ok(!!space, 'the build record has no Genie Agent (genie_space_id)'); c.ok(!/base table|not one of the Genie Agent/i.test(m.blob), 'the build record names a base table error');
  if (space) {
    const g = await dbx(`/api/2.0/genie/spaces/${encodeURIComponent(space)}?include_serialized_space=true`); c.ok(g.status === 200, `genie space ${space} read answered ${g.status}`);
    let s = {}; try { s = JSON.parse(g.json?.serialized_space || '{}'); } catch { s = {}; }
    const tables = new Set((s.data_sources?.tables || []).map((t) => String(t.identifier).toLowerCase())); const joins = s.instructions?.join_specs || [];
    c.ok(joins.length > 0, 'the Genie Agent has no join spec to check');
    const stray = joins.flatMap((j) => [j.left?.identifier, j.right?.identifier]).filter(Boolean).filter((i) => !tables.has(String(i).toLowerCase()));
    c.ok(!stray.length, `join spec uses tables that are not the agent's: ${stray.slice(0, 3).join(',')}`);
  }
  return verdict(c, `Genie Agent ${space} built, every join spec table is one of its tables`);
});

mvpStep('REQ-251', async (m, { page }) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`);
  const kmax = findDeep({ st: m.st, diag: m.diag, out: m.out }, (o) => [o.name, o.widget, o.key, o.id].some((v) => /^k_max$/i.test(String(v || ''))));
  c.ok(!!kmax, 'no k_max widget in the build record (status, diagnostics, output), so the build was not tested');
  c.ok(!kmax || !/a data value/i.test(JSON.stringify(kmax)), `the k_max widget carries the placeholder: ${trim(JSON.stringify(kmax), 120)}`);
  c.ok(!/App-fit[^"]{0,80}(fail|not)/i.test(m.blob), 'the build record shows an App-fit failure');
  c.ok(/^https:\/\//.test(m.appUrl), 'no published App to read');
  c.ok(m.st.page_set_aside === false, `the build status does not report the page kept (page_set_aside ${JSON.stringify(m.st.page_set_aside)})`);
  const app = m.appUrl ? await appGet(m.appUrl.replace(/#.*$/, '').replace(/\/$/, ''), '/api/app') : { status: 0, json: null };
  c.ok(app.status === 200, `the App's /api/app answered ${app.status}`); const fit = appFit(app.json, m.uc); c.ok(fit.ok, fit.why);
  if (m.appUrl) { await page.goto(m.appUrl.replace(/#.*$/, ''), { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 4000); c.ok(!/a data value/i.test(await body(page)), 'the App page shows "a data value"'); }
  return verdict(c, `k_max widget present without a placeholder (${trim(JSON.stringify(kmax), 80)}), build ${m.status}, page.json passed App-fit (App serves page ${fit.pages?.join(',')}, not set aside), App page has no "a data value"`);
});

mvpStep('REQ-326', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} ended ${m.status}, a busy error must not fail it`);
  const failed = (m.run?.tasks || []).filter((t) => t.result_state === 'FAILED').map((t) => t.task_key);
  c.ok(!failed.length, `${plural(failed.length, "task")} failed: ${failed.join(',')}`); c.ok(m.run?.result_state === 'SUCCESS', `job state ${m.run?.result_state || m.run?.life_cycle_state}`);
  const hits = busyRetries(m.st.steps);
  if (!hits.length) return NOT_TRIGGERED(`no Genie round of build ${m.runId} was refused busy and run again; inject a transient 429/503 on the last Genie round and rebuild`);
  const good = hits.find((h) => h.last && h.retried && h.ended !== 'ended_error');
  c.ok(!!good, `busy rounds recorded (${hits.map((h) => `${h.phase} round ${h.round}${h.last ? ' last' : ''}${h.retried ? ' retried' : ''}`).join('; ')}) but none is a Genie last round that ran again without error`);
  return verdict(c, `Genie ${good?.phase} last round ${good?.round} was refused busy, ran again and ended ${good?.ended}; no task failed, the build ended ${m.status}`);
});

mvpStep('REQ-327', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`); c.ok(!/found no dates/i.test(m.blob), 'the build record says "date filter ... found no dates"');
  c.ok(/^n0*3[_-]u0*1$/i.test(m.uc), `use case ${m.uc} is not N03-U01`);
  c.ok(/^https:\/\//.test(m.appUrl), 'App not published (no app_url)');
  const f = m.appUrl ? await appGet(m.appUrl.replace(/#.*$/, '').replace(/\/$/, ''), '/api/filters') : { status: 0, text: '' };
  c.ok(f.status === 200, `/api/filters answered ${f.status}`); c.ok(/trip_date/i.test(f.text || ''), '/api/filters does not list a trip_date filter');
  const dateFilter = findDeep(f.json, (o) => /trip_date/i.test(String(o.name || o.column || o.key || o.id || '')));
  c.ok(!!dateFilter && !/found no dates|"dates"\s*:\s*\[\s*\]|"values"\s*:\s*\[\s*\]/i.test(JSON.stringify(dateFilter)), `the trip_date filter is missing or has no dates: ${trim(JSON.stringify(dateFilter), 120)}`);
  return verdict(c, `N03-U01 published, /api/filters 200 with a trip_date filter that has dates, no "found no dates"`);
});

mvpStep('REQ-332', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`); c.ok(m.run?.result_state === 'SUCCESS', `job state ${m.run?.result_state || m.run?.life_cycle_state}`);
  const exp = experienceOf(m.latest); c.ok(['agentic', 'both'].includes(exp), `the build chose experience ${exp}, not Agentic App, so shell_actions was not exercised`);
  const app = m.appUrl ? await appGet(m.appUrl.replace(/#.*$/, '').replace(/\/$/, ''), '/api/app') : { status: 0, json: null };
  c.ok(app.status === 200 && ['agentic', 'both'].includes(app.json?.experience), `the published App's /api/app answered ${app.status} with experience ${app.json?.experience}, not an Agentic App`);
  c.ok(/shell_actions/i.test(m.blob), 'the build record never mentions shell_actions, so the check is empty');
  c.ok(!/No module named/i.test(m.blob), 'the build says "No module named ..." (shell_actions)'); c.ok(/^https:\/\//.test(m.appUrl), 'no Agentic App published'); c.ok(!!m.latest.genie_space_id, 'no Genie Agent built');
  return verdict(c, `Agentic build (experience ${exp}, App serves ${app.json?.experience}) job SUCCESS, shell_actions present, Agentic App and Genie Agent ${m.latest.genie_space_id} built, no missing module`);
});

mvpStep('REQ-346', async (m) => {
  const c = checks(); c.ok(m.built, `build ${m.runId} status ${m.status}`); c.ok(!/a repair tried to change it|could not group by the records/i.test(m.blob), 'the REQ-331 guard refused the repair'); c.ok(/^https:\/\//.test(m.appUrl), 'App not published');
  if (!/GENIE-RULE-METHODS FIRED/.test(m.blob)) return NOT_TRIGGERED(`no GENIE-RULE-METHODS FIRED repair is recorded in build ${m.runId}; the method-only repair did not happen`);
  return verdict(c, `a method-text repair fired in build ${m.runId}, the REQ-331 guard (which refuses any repair changing more than the method text) did not refuse it, App published`);
});

step('REQ-374', async ({ page }) => {
  const c = checks(); const sid = a['session-374']; if (!sid) return blocked('--session-374 (Discover on a table where each product has one unitPrice) not given');
  const tbl = a['table-374']; if (!tbl || !SAFE_ID.test(tbl) || tbl.split('.').length !== 3) return blocked('--table-374 CATALOG.SCHEMA.TABLE (the table run Discover read) not given');
  const d = (await appGet(APP, '/api/defaults')).json || {}; const wh = a.warehouse || d.warehouseId;
  const pc = a['product-col'] || 'product'; const uc0 = a['price-col'] || 'unitPrice';
  if (!wh || !SAFE_ID.test(pc) || !SAFE_ID.test(uc0)) return blocked('no warehouse, or an unsafe --product-col/--price-col');
  const sql = await dbx('/api/2.0/sql/statements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ warehouse_id: wh, wait_timeout: '30s', statement: `SELECT COUNT(*) AS n, (SELECT COUNT(*) FROM (SELECT \`${pc}\` FROM ${tbl} GROUP BY \`${pc}\` HAVING COUNT(DISTINCT \`${uc0}\`) > 1)) AS multi FROM ${tbl}` }) });
  const row = sql.json?.result?.data_array?.[0] || [];
  c.ok(Number(row[0]) > 0 && Number(row[1]) === 0, `table ${tbl} is not a one-unitPrice-per-product table (rows ${row[0]}, products with several prices ${row[1]}; sql ${sql.status})`);
  const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&session_id=${encodeURIComponent(sid)}`;
  const list = (await appGet(APP, `/api/inspire/usecases?${q}`)).json; const ucs = Array.isArray(list) ? list : list?.usecases || list?.use_cases || [];
  const names = ucs.map((u) => String(u.Name || u.name || '')).filter(Boolean);
  c.ok(names.length > 0, `session ${sid} has no use cases, so nothing was judged`);
  const bad = names.filter(pricingByDemand);
  c.ok(!bad.length, `Discover proposed a demand-driven pricing use case: ${trim(bad.join(' | '), 140)}`);
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 3000);
  const t = await body(page); c.ok(!/Set Product Prices by Demand Response/i.test(t), 'Review lists "Set Product Prices by Demand Response"'); c.ok(!/Too few groups hold at least the minimum rows/i.test(t), 'Review blames the row scope');
  return verdict(c, `${tbl} has one price per product, ${names.length} use cases, none pairs pricing with demand, no row-scope blame`);
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await runSteps(STEPS, { name: 'batch4' });
