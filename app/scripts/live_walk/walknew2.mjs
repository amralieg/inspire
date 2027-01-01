import { readFileSync } from 'node:fs';
import { a, APP, checks, settle, trim, blocked, verdict, appGet, session, reviewPage, useCase, mvpPage, runSteps } from './batchlib.mjs';
import { dashFailures, alertFailures, genieFailures, BAD } from './walk634.mjs';
import { EMPTY_STATE } from './openScreen.mjs';
import { openValueWizard, waitNextEnabled, VALUE_CTRL } from './walkpick.mjs';

export const STEPS = [];
const step = (req, fn, o = {}) => STEPS.push({ req, fn, ...o });
const API_ONLY = { vps: ['desktop'] };
const body = (page) => page.locator('body').innerText().then((t) => t.replace(/\s+/g, ' '));
const HOST = () => (process.env.WALK_HOST || '').replace(/\/$/, '');
const need = (name, why) => (a[name] ? '' : `--${name} ${why}`);
const demo = { run: a['demo-run'] || '', session: '' };

export async function runText(runId, get = appGet) {
  const run = await get(APP, `/api/run/${runId}`);
  const out = await get(APP, `/api/run/${runId}/output`);
  const tasks = run.json?.tasks || [];
  const text = [run.json?.state_message, ...tasks.map((t) => `${t.state_message || ''} ${t.error || ''}`), out.text].join(' ');
  return { run, out, tasks, text, state: `${run.json?.life_cycle_state}/${run.json?.result_state}` };
}

export async function assetLinks(page, sid, uc) {
  await page.goto(`${APP}/#/build/${sid}/${uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const read = (id) => page.locator(`[data-asset-panel="${id}"] a[href]`).evaluateAll((l) => l.map((e) => e.href)).catch(() => []);
  return { dash: (await read('dashboard'))[0] || '', genie: (await read('genie_space'))[0] || '', alert: (await read('alert'))[0] || '' };
}

export const alertIdOf = (href) => (/alerts?\/([0-9a-f-]{8,})/i.exec(href || '') || [])[1] || '';


const fails = (fn) => { const c = checks(); fn(c); return c.failures; };
const pick = (re, t, n = 120) => trim((re.exec(t || '') || [])[0], n);
const MONEY = /[$€£]\s?\d[\d.,]*\s?[KMB]?|\d[\d.,]*\s?[KMB]\b/;
export const REVIEWED = /(?<!\bnot\s)(?<!\d\s)\breviewed\b/i;

export const judge1408 = (f) => fails((c) => {
  c.ok(!BAD.test(f.review), `Review page shows a defect text "${pick(BAD, f.review, 40)}"`);
  c.ok(f.dash > 0 && f.alert > 0, `Build page has no Dashboard panel (${f.dash}) or Alert panel (${f.alert}): the run was not built with both outputs`);
  if (f.published) return;
  const reason = String(f.reason || '').replace(/\s+/g, ' ').trim();
  c.ok(reason.length > 40 && !/^App not published\.?$/i.test(reason) && /page|screen|chart|route|tile|error|missing|blank|empty|failed/i.test(reason), `App not published and the reason does not name the page problem: "${trim(reason || 'no reason shown', 120)}"`);
});

export const judge1441Links = (l) => fails((c) => {
  c.ok(!!l.dash, 'no dashboard link on the Build page'); c.ok(!!l.genie, 'no Genie link on the Build page'); c.ok(!!l.alert, 'no alert link on the Build page');
});

export const chartNumbers = (bodies) => bodies.flatMap((b) => Object.values(b?.charts || {}).flatMap((ch) => (ch?.rows || []).flatMap((r) => Object.entries(r).filter(([k]) => /^y\d+$/.test(k)).map(([, v]) => Number(v))))).filter((n) => Number.isFinite(n));

export const judge147 = (f) => fails((c) => {
  c.ok(f.status === 200 && f.resultState === 'SUCCESS', `build job state ${f.state} (http ${f.status})`);
  if (!f.url) return c.ok(false, 'App not published: no Open App link for the use case');
  c.ok(!EMPTY_STATE.test(f.text) && !BAD.test(f.text), `published App shows an empty or defect text "${(EMPTY_STATE.exec(f.text) || BAD.exec(f.text) || [])[0]}"`);
  c.ok(f.charts.length > 0, 'the App served no chart data (no response with charts)');
  c.ok(f.charts.some((n) => n > 0), `every chart value is zero at the default filters (${f.charts.length} chart values read)`);
});

export const judge1478 = (f) => fails((c) => {
  c.ok(f.hasInput, 'no Business Name input on the Launch page');
  c.ok(/Business Name/i.test(f.shown) || /Business Name is required/i.test(f.body), `no Business Name required message shown: "${trim(f.shown, 100)}"`);
  c.ok(f.posts.length === 0, `a run request was sent with an empty Business Name: ${f.posts.join(',')}`);
  c.ok(f.kept === 'Walk Row 1478', 'typed Business Name did not stay in the field');
  c.ok(!/Enter a Business Name|Business Name is required/i.test(f.after), `required message still shown after typing a name: "${trim(f.after, 100)}"`);
});

const findParam = (o, re) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (re.test(k) && typeof v !== 'object') return String(v); const r = findParam(v, re); if (r !== undefined) return r; } return undefined; };
export const judge1482 = (f) => fails((c) => {
  c.ok(f.status === 200, `run read http ${f.status}`);
  c.ok(!/group_by is .*requires? all|this use case requires all/i.test(f.text), `notebook rejected the explicit group_by: "${pick(/group_by is[^.]{0,120}/i, f.text)}"`);
  c.ok(f.groupBy === 'customer_name', `the build did not run with the explicit group_by customer_name (it ran with "${f.groupBy ?? 'none'}"): user input did not win`);
  const message = String(f.message || '');
  c.ok(f.resultState === 'SUCCESS' || (/group|customer/i.test(message) && !/group_by|Traceback|ValueError|Exception/.test(message)), `build ${f.state} without a plain mismatch message: "${trim(message || 'no message', 120)}"`);
});

export const judge1483 = (f) => fails((c) => {
  c.ok(f.status === 200, `run read http ${f.status}`);
  c.ok(!/TypeError[^.]{0,40}float\(\)?|float\(None\)|inspire_record_denominator[^.]{0,80}TypeError/i.test(f.text), `TypeError float(None) from inspire_record_denominator: "${pick(/.{0,60}float\(None\).{0,40}/, f.text)}"`);
  c.ok(f.resultState === 'SUCCESS', `Discover run ended ${f.state}`);
});

export const GENERATED = (path) => !!path && !/inspire_discover/i.test(path);
export const judge1485 = (f) => fails((c) => {
  c.ok(f.id !== f.discoverRun, 'the run is the Discover job, not a generated use case notebook run');
  c.ok(f.status === 200, `run read http ${f.status}`);
  c.ok(f.tasks.some((t) => GENERATED(t.notebook_path)), `no task ran a generated use case notebook (paths: ${f.tasks.map((t) => t.notebook_path).join(', ') || 'none'})`);
  c.ok(!/SyntaxError|unterminated f-string/i.test(f.text), `SyntaxError in generated notebook: "${pick(/.{0,40}(SyntaxError|unterminated f-string).{0,60}/i, f.text)}"`);
  c.ok(!/CANNOT_DETERMINE_TYPE/.test(f.text), 'PySpark CANNOT_DETERMINE_TYPE in generated notebook');
  c.ok(f.resultState === 'SUCCESS', `notebook run ended ${f.state}`);
});

export const judge1533 = (f) => fails((c) => {
  c.ok(f.owner && f.me && f.owner.toLowerCase() !== f.me.toLowerCase(), `the session is owned by the walk user (${f.me || 'unknown'}), so the 403 this row guards can never happen`);
  c.ok(!f.openError, `the Value dialog flow stopped: ${f.openError}`);
  c.ok(f.dialogs > 0, 'the Value dialog did not open');
  c.ok(f.seen.some((x) => x === 'POST 200') || f.planShown, `POST value/case-plan did not answer 200 and no plan step was shown: ${f.seen.join(', ') || 'no request'}`); // a calculated row reopens on its saved plan (REQ-544): no case-plan POST by design
  c.ok(!f.seen.some((x) => /POST 40[13]/.test(x)), `case-plan refused: ${f.seen.join(', ')}`);
  c.ok(f.text.trim().length > 60 && f.alerts === 0, 'no plan shown in the dialog or an error alert is shown');
});

export const DEEP_VALUE_STEP = /Valuing the Shortlisted|Deep Value/i;
export const hasDeepValueRow = (rows) => (rows || []).some((x) => DEEP_VALUE_STEP.test(`${x.step_name} ${x.sub_step_name} ${x.message}`));
const withDeepValue = async (q, sid) => hasDeepValueRow(((await appGet(APP, `/api/inspire/steps?${q}&session_id=${sid}`)).json || {}).steps);
const NO_DEEP_SESSION = 'no finished session has a deep value step row (Valuing the Shortlisted Use Cases): run Discover on this install first';

export const judge1558 = (f) => fails((c) => {
  const rows = [...f.rows].filter((x) => x.last_updated).sort((p, q) => Date.parse(p.last_updated) - Date.parse(q.last_updated));
  const dv = rows.findIndex((x) => DEEP_VALUE_STEP.test(`${x.step_name} ${x.sub_step_name} ${x.message}`));
  c.ok(dv >= 0, 'no progress step names deep value (Valuing the Shortlisted Use Cases)');
  if (dv >= 0) {
    const tail = rows.slice(dv); let gap = 0;
    for (let i = 1; i < tail.length; i += 1) gap = Math.max(gap, Date.parse(tail[i].last_updated) - Date.parse(tail[i - 1].last_updated));
    c.ok(tail.length > 1, 'only one progress step written for deep value');
    c.ok(gap <= 300000, `a gap of ${Math.round(gap / 60000)} min between progress steps`);
  }
  c.ok(/Valuing the Shortlisted|Deep Value/i.test(f.monitor), 'Monitor does not name the deep value stage');
});

export const totalOf = (t) => (MONEY.exec(String(t || '')) || [''])[0].replace(/\s+/g, '');
export const judge1571 = (totals) => fails((c) => {
  const nums = totals.map(totalOf);
  c.ok(nums.every(Boolean), `value at stake is not a number in ${nums.filter((x) => !x).length} of ${totals.length} loads: ${totals.map((t) => `"${trim(t, 30)}"`).join(' | ')}`);
  c.ok(new Set(nums).size === 1, `value at stake changed across reloads: ${nums.join(' | ')}`);
});

export const judge1572 = (f) => fails((c) => {
  c.ok(f.text.length > 0, 'the Build MVP wizard did not open');
  c.ok(!REVIEWED.test(f.text), `wizard labels a value Reviewed while the header says 0 reviewed calculations: "${pick(/.{0,40}\breviewed\b.{0,40}/i, f.text, 100)}"`);
});

export const judge1573 = (f) => fails((c) => {
  c.ok(/\brc\.8\b/.test(f.upgradeLog), 'the upgrade log does not show an upgrade from rc.8');
  c.ok(!/\brc\.8\b/.test(f.build), `the App still reports rc.8: ${trim(f.build, 80)}`);
  c.ok(f.status === 200, `run read http ${f.status}`);
  c.ok(!/ENOENT|inspire_discover[^ ]* (was )?not found|No such file/i.test(f.text), `notebook not found: "${pick(/.{0,60}(ENOENT|No such file|not found).{0,60}/i, f.text)}"`);
  c.ok(f.tasks.some((t) => /inspire_discover/.test(t.notebook_path || '')), `no task ran inspire_discover (paths: ${f.tasks.map((t) => t.notebook_path).join(', ')})`);
  c.ok(f.lifecycle !== 'INTERNAL_ERROR', `Discover run ${f.state}`);
});

export const judge1589 = (f) => fails((c) => {
  c.ok(f.seen.length > 0, 'POST /api/demo-data/start was never sent');
  c.ok(f.seen.every((x) => x.status === 200), `POST /api/demo-data/start answered ${f.seen.map((x) => x.status).join(',')}`);
  c.ok(f.seen.every((x) => x.json), 'the response was not JSON');
  c.ok(!/is not valid JSON|Unexpected token/i.test(f.text), `the page shows a JSON parse error: "${pick(/.{0,30}(not valid JSON|Unexpected token).{0,30}/i, f.text, 80)}"`);
  c.ok(!!(f.started?.inspire_run_id || f.started?.run_id || f.started?.session_id), 'no run id in the response: the run did not start');
});

export const judge1591 = (f) => fails((c) => {
  c.ok(f.manager === false, `the walk user must be a non-manager (/api/health manager: ${f.manager}); the row is about people who are not App managers`);
  c.ok(f.run === 200, `GET /api/run/${f.id} answered ${f.run}`);
  c.ok(f.out === 200, `GET /api/run/${f.id}/output answered ${f.out}`);
  c.ok(!/not recorded|unrecorded|cannot read this run|do not have access/i.test(f.monitor), `Monitor shows the run unrecorded: "${pick(/.{0,40}(not recorded|unrecorded|cannot read this run|do not have access).{0,40}/i, f.monitor, 100)}"`);
  c.ok(f.cancel?.allowed === true, `a non-manager who launched the run may not cancel it: ${trim(JSON.stringify(f.cancel), 140)}`);
  c.ok(f.controls > 0, 'Monitor offers no enabled cancel or run again control');
});

step('REQ-1408', async ({ page }) => {
  const sid = await session(); const uc = await useCase(page);
  if (!sid || !uc) return blocked('no session or use case to open Review R04/R05');
  await reviewPage(page); const review = await body(page);
  await page.goto(`${APP}/#/build/${sid}/${uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const published = await page.locator('a:has-text("Open App")').count() > 0;
  const f = { review, published, dash: await page.locator('[data-asset-panel="dashboard"]').count(), alert: await page.locator('[data-asset-panel="alert"]').count(), reason: '' };
  if (!published) f.reason = (await page.locator('[data-asset-failure], [data-control-detail], [role=alert]').allInnerTexts()).join(' ');
  const bad = judge1408(f);
  return verdict({ failures: bad }, published ? 'App published, Open App link present, Dashboard and Alert panels shown' : `not published, reason names the problem: ${trim(f.reason, 120)}`);
});

step('REQ-1441', async ({ page }) => {
  const c = checks(); const sid = await session(); const uc = await useCase(page);
  if (!sid || !uc) return blocked('no session or use case with a built MVP');
  const links = await assetLinks(page, sid, uc);
  const dash = a.dash || links.dash; const genie = a.genie || links.genie; const alert = a.alert || alertIdOf(links.alert);
  if (!dash && !genie && !alert) return blocked('the Build page lists no dashboard, Genie or alert link: build the MVP with Dashboard and Alert first');
  c.failures.push(...judge1441Links({ dash, genie, alert }));
  const wa = { ...a, dash, genie, alert, warehouse: a.warehouse };
  if (dash) c.failures.push(...await dashFailures(page, wa));
  if (alert) c.failures.push(...await alertFailures(wa));
  if (genie) c.failures.push(...await genieFailures(page, wa));
  return verdict(c, 'dashboard, Genie space and alert opened with no error');
});

step('REQ-147', async ({ page }) => {
  const why = need('build-run', '<Build MVP N01-U01 job run id> is required');
  if (why) return blocked(why);
  const r = await runText(a['build-run']); const bodies = [];
  page.on('response', async (res) => { if (!/json/i.test(res.headers()['content-type'] || '')) return; const j = await res.json().catch(() => null); if (j && typeof j === 'object' && j.charts) bodies.push(j); });
  const url = await mvpPage(page); await settle(page, 4000);
  const f = { status: r.run.status, resultState: r.run.json?.result_state, state: r.state, url, text: url ? await body(page) : '', charts: chartNumbers(bodies) };
  return verdict({ failures: judge147(f) }, `build job SUCCESS, App published, ${f.charts.filter((n) => n > 0).length} of ${f.charts.length} chart values non-zero`);
}, API_ONLY);

step('REQ-1478', async ({ page }) => {
  const posts = [];
  page.on('request', (q) => { if (q.method() !== 'POST' || !/\/api\/run(\/check)?$/.test(new URL(q.url()).pathname)) return; let p = null; try { p = JSON.parse(q.postData() || '{}').params; } catch { /* not json */ } if (p && Object.keys(p).length) posts.push(new URL(q.url()).pathname); });
  await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  const name = page.getByPlaceholder(/Contoso|Acme/).first(); const f = { hasInput: await name.count() > 0, posts };
  if (f.hasInput) {
    await name.fill('');
    await page.getByRole('button', { name: /^Start run/ }).first().click({ timeout: 5000, force: true }).catch(() => {}); await settle(page, 1500);
    f.shown = await page.locator('#launch-block, [role=alert], [data-launch-block]').allInnerTexts().then((l) => l.join(' ')).catch(() => ''); f.body = await body(page);
    await name.fill('Walk Row 1478'); await settle(page, 800);
    f.kept = await name.inputValue(); f.after = await page.locator('#launch-block, [data-launch-block]').allInnerTexts().then((l) => l.join(' ')).catch(() => '');
  }
  return verdict({ failures: judge1478({ shown: '', body: '', after: '', kept: '', ...f }) }, 'empty name: no run request, required message shown; typed name kept and message cleared');
}, API_ONLY);

step('REQ-1482', async () => {
  const why = need('groupby-run', '<Build MVP job run id started with explicit group_by customer_name> is required');
  if (why) return blocked(why);
  const r = await runText(a['groupby-run']);
  const f = { status: r.run.status, text: r.text, state: r.state, resultState: r.run.json?.result_state, message: r.run.json?.state_message || '', groupBy: findParam(r.run.json, /(^|_)group_by$/) };
  return verdict({ failures: judge1482(f) }, `no group_by rejection; build ${r.state} grouped by ${f.groupBy}`);
}, API_ONLY);

step('REQ-1483', async () => {
  const why = need('discover-run', '<completed Discover run id> is required');
  if (why) return blocked(why);
  const r = await runText(a['discover-run']);
  return verdict({ failures: judge1483({ status: r.run.status, text: r.text, state: r.state, resultState: r.run.json?.result_state }) }, `Discover run ${r.state}, no float(None) TypeError`);
}, API_ONLY);

step('REQ-1485', async () => {
  const id = a['nb-run'];
  if (!id) return blocked('--nb-run <generated use case notebook run id> is required (a Discover run is not a generated notebook run)');
  const r = await runText(id);
  return verdict({ failures: judge1485({ id, discoverRun: a['discover-run'], status: r.run.status, tasks: r.tasks, text: r.text, state: r.state, resultState: r.run.json?.result_state }) }, `generated notebook run ${r.state}, no SyntaxError or CANNOT_DETERMINE_TYPE`);
}, API_ONLY);

step('REQ-1533', async ({ page }) => {
  const sid = a.session; if (!sid) return blocked('--session <a run NOT owned by the walk user> is required');
  const why = need('owner', '<email of the person who launched that session> is required');
  if (why) return blocked(why);
  const me = (await appGet(APP, '/api/me')).json?.person?.username || '';
  const seen = []; page.on('response', (r) => { if (/value\/case-plan/.test(r.url())) seen.push(`${r.request().method()} ${r.status()}`); });
  await reviewPage(page);
  const uc = await useCase(page);
  const d = page.locator('[role=dialog]');
  await page.locator(`[data-row-key="${uc}"]`).first().click({ timeout: 15000 }).catch(() => {});
  let openError = ''; let planShown = false;
  try {
    await openValueWizard(page, page.locator('[data-use-case-row]').filter({ has: page.locator(VALUE_CTRL) }).first());
    await d.first().waitFor({ timeout: 20000 });
    const next = d.getByRole('button', { name: /^(Next|Continue)$/ }).first();
    await waitNextEnabled(page, next, 'data', 150000);
    await next.click();
    await d.getByRole('checkbox').first().waitFor({ timeout: 90000 });
    planShown = true;
  } catch (e) { openError = String(e.message).split('\n')[0].slice(0, 200); }
  await page.waitForTimeout(3000);
  const f = { openError, planShown, owner: a.owner, me, seen, dialogs: await d.count(), text: await d.first().innerText().catch(() => ''), alerts: await d.locator('[role=alert]').count() };
  return verdict({ failures: judge1533(f) }, `session owned by ${a.owner}, walk user ${me}: case-plan ${seen.join(', ')}, plan shown`);
}, API_ONLY);

step('REQ-1558', async ({ page }) => {
  const sid = await session(withDeepValue); if (!sid) return blocked(NO_DEEP_SESSION);
  const d = (await appGet(APP, '/api/defaults')).json || {};
  const st = await appGet(APP, `/api/inspire/steps?inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(a.warehouse || d.warehouseId || '')}&session_id=${sid}`);
  const rows = (st.json?.steps || []).filter((x) => x.last_updated);
  if (!rows.length) return blocked(`no step rows for session ${sid} (http ${st.status})`);
  await page.goto(`${APP}/#/monitor/${sid}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  return verdict({ failures: judge1558({ rows, monitor: await body(page) }) }, `${rows.length} step rows, deep value named, no gap over 5 min, Monitor names it`);
}, API_ONLY);

step('REQ-1571', async ({ page }) => {
  const sid = await session(); if (!sid) return blocked('no session to open');
  const totals = [];
  for (let i = 0; i < 4; i += 1) {
    await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); if (i) await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-run-value]').first().waitFor({ timeout: 60000 }).catch(() => {}); await page.locator('[data-run-value-state="loading"]').first().waitFor({ state: 'detached', timeout: 60000 }).catch(() => {}); await settle(page, 6000);
    totals.push((await page.locator('[data-run-value]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim());
  }
  return verdict({ failures: judge1571(totals) }, `total ${totalOf(totals[0])} on 4 loads (first plus 3 reloads)`);
}, API_ONLY);

step('REQ-1572', async ({ page }) => {
  const sid = await session(); const uc = await useCase(page);
  if (!sid || !uc) return blocked('no session or use case');
  await reviewPage(page); const head = await body(page);
  const n = Number((/(\d+) reviewed calculations?/i.exec(head) || [])[1] ?? NaN);
  if (!Number.isFinite(n)) return blocked('Review header shows no reviewed-calculations count');
  if (n !== 0) return blocked(`session has ${n} reviewed calculations; this row needs a session with 0`);
  await page.locator(`[data-row-key="${uc}"]`).first().click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click({ timeout: 20000 }).catch(() => {});
  const d = page.locator('[role=dialog]').first(); await d.waitFor({ timeout: 20000 }).catch(() => {}); await settle(page, 3000);
  return verdict({ failures: judge1572({ text: await d.innerText().catch(() => '') }) }, 'header 0 reviewed calculations; no Reviewed label in the wizard');
}, API_ONLY);

step('REQ-1573', async () => {
  const why = need('discover-run', '<Discover run id started after the in-app upgrade from rc.8> is required') || need('upgrade-log', '<installer output of the in-app upgrade from rc.8> is required');
  if (why) return blocked(why);
  const r = await runText(a['discover-run']);
  const health = await appGet(APP, '/api/health');
  const f = { upgradeLog: readFileSync(a['upgrade-log'], 'utf8'), build: JSON.stringify(health.json?.build || ''), status: r.run.status, text: r.text, tasks: r.tasks, lifecycle: r.run.json?.life_cycle_state, state: r.state };
  return verdict({ failures: judge1573(f) }, `upgraded from rc.8, Discover started: ${r.state}, inspire_discover found`);
}, API_ONLY);

export const finalStarts = (seen, launches) => seen.map((x) => (x.launch && launches[x.launch]) || x);

step('REQ-1589', async ({ page }) => {
  const raw = []; const launches = {};
  const read = async (r) => { const t = await r.text().catch(() => ''); try { return JSON.parse(t); } catch { return null; } };
  page.on('response', async (r) => {
    if (/\/api\/demo-data\/start/.test(r.url())) { const j = await read(r); raw.push({ status: r.status(), json: j, launch: r.status() === 202 ? j?.launch_id : undefined }); }
    const m = /\/api\/run\/launch\/([^/?]+)/.exec(r.url());
    if (m && r.status() !== 202) launches[m[1]] = { status: r.status(), json: await read(r) };
  });
  await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  await page.locator('[data-start-new]').first().click({ timeout: 20000 });
  await page.locator('[data-wiz-no-data]').first().click({ timeout: 20000 });
  await settle(page, 1500);
  await page.getByPlaceholder(/Regional Airline/).first().fill('Walk Sample', { timeout: 20000 });
  await page.getByPlaceholder(/demo for an airline/).first().fill('A small retailer: stores, products and daily sales.', { timeout: 20000 });
  await page.getByRole('button', { name: /Generate data/ }).first().click({ timeout: 20000 });
  await page.waitForTimeout(15000);
  for (let n = 0; n < 24 && raw.some((x) => x.launch && !launches[x.launch]); n += 1) await page.waitForTimeout(5000);
  const seen = finalStarts(raw, launches); const started = [...seen].reverse().find((x) => x.json)?.json || null;
  const out = judge1589({ seen, started, text: await body(page) });
  demo.run = String(started?.inspire_run_id || started?.run_id || demo.run || ''); demo.session = String(started?.session_id || '');
  return verdict({ failures: out }, `POST /api/demo-data/start 200 JSON, run ${demo.run} started`);
}, { ...API_ONLY, expectedBad: [] });

step('REQ-1591', async ({ page }) => {
  const id = demo.run || a['demo-run'];
  if (!id) return blocked('no sample-data run id: REQ-1589 did not start one and --demo-run is not given');
  const run = await appGet(APP, `/api/run/${id}`); const out = await appGet(APP, `/api/run/${id}/output`);
  const cancel = await appGet(APP, `/api/run/${id}/cancel`); const health = await appGet(APP, '/api/health');
  const sid = demo.session || a['demo-session'] || String(run.json?.session_id || '');
  await page.goto(`${APP}/#/monitor/${sid}/${id}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  const buttons = page.getByRole('button', { name: /Cancel|Run again|Rerun/i });
  let controls = 0; for (let i = 0; i < await buttons.count(); i += 1) if (await buttons.nth(i).isEnabled()) controls += 1;
  const f = { id, manager: health.json?.manager ?? null, run: run.status, out: out.status, cancel: cancel.json, monitor: await body(page), controls };
  return verdict({ failures: judge1591(f) }, `run ${id} recorded (200 and 200), Monitor shows it, non-manager may cancel and run again`);
}, API_ONLY);

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  await runSteps(STEPS, { name: 'new2' });
}
