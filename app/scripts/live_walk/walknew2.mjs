import { a, APP, checks, settle, trim, blocked, verdict, appGet, session, reviewPage, useCase, mvpPage, mvpUrl, runSteps, currentToken } from './batchlib.mjs';
import { dashFailures, alertFailures, genieFailures, BAD } from './walk634.mjs';
import { EMPTY_STATE } from './openScreen.mjs';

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

step('REQ-1408', async ({ page }) => {
  const c = checks(); const sid = await session(); const uc = await useCase(page);
  if (!sid || !uc) return blocked('no session or use case to open Review R04/R05');
  await reviewPage(page); const review = await body(page);
  c.ok(!BAD.test(review), `Review page shows a defect text "${(BAD.exec(review) || [])[0]}"`);
  await page.goto(`${APP}/#/build/${sid}/${uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  const text = await body(page);
  const published = await page.locator('a:has-text("Open App")').count() > 0;
  const dash = await page.locator('[data-asset-panel="dashboard"]').count(); const alert = await page.locator('[data-asset-panel="alert"]').count();
  c.ok(dash > 0 && alert > 0, `Build page has no Dashboard panel (${dash}) or Alert panel (${alert}): the run was not built with both outputs`);
  if (published) return verdict(c, 'App published, Open App link present, Dashboard and Alert panels shown');
  const reason = (await page.locator('[data-asset-failure], [data-control-detail], [role=alert]').allInnerTexts()).join(' ').replace(/\s+/g, ' ').trim();
  c.ok(reason.length > 40 && !/^App not published\.?$/i.test(reason) && /page|screen|chart|route|tile|error|missing|blank|empty|failed/i.test(reason), `App not published and the reason does not name the page problem: "${trim(reason || text.match(/not published.{0,80}/i)?.[0] || 'no reason shown', 120)}"`);
  return verdict(c, `not published, reason names the problem: ${trim(reason, 120)}`);
});

step('REQ-1441', async ({ page }) => {
  const c = checks(); const sid = await session(); const uc = await useCase(page);
  if (!sid || !uc) return blocked('no session or use case with a built MVP');
  const links = await assetLinks(page, sid, uc);
  const dash = a.dash || links.dash; const genie = a.genie || links.genie; const alert = a.alert || alertIdOf(links.alert);
  if (!dash && !genie && !alert) return blocked('the Build page lists no dashboard, Genie or alert link: build the MVP with Dashboard and Alert first');
  c.ok(!!dash, 'no dashboard link on the Build page'); c.ok(!!genie, 'no Genie link on the Build page'); c.ok(!!alert, 'no alert link on the Build page');
  const wa = { ...a, dash, genie, alert, warehouse: a.warehouse };
  if (dash) c.failures.push(...await dashFailures(page, wa));
  if (alert) c.failures.push(...await alertFailures(wa));
  if (genie) c.failures.push(...await genieFailures(page, wa));
  return verdict(c, 'dashboard, Genie space and alert opened with no error');
});

step('REQ-147', async ({ page }) => {
  const c = checks(); const why = need('build-run', '<Build MVP N01-U01 job run id> is required');
  if (why) return blocked(why);
  const r = await runText(a['build-run']);
  c.ok(r.run.status === 200 && r.run.json?.result_state === 'SUCCESS', `build job state ${r.state} (http ${r.run.status})`);
  const url = await mvpPage(page);
  if (!url) { c.failures.push('App not published: no Open App link for the use case'); return verdict(c, ''); }
  const t = await body(page);
  c.ok(!EMPTY_STATE.test(t) && !BAD.test(t), `published App shows an empty or defect text "${(EMPTY_STATE.exec(t) || BAD.exec(t) || [])[0]}"`);
  const nums = (await page.locator('svg text, canvas ~ *, [data-chart] text').allInnerTexts().catch(() => [])).map((x) => Number(String(x).replace(/[^0-9.-]/g, ''))).filter((n) => Number.isFinite(n));
  c.ok(nums.some((n) => n > 0), `no chart shows a non-zero value at the default filters (${nums.length} numbers read)`);
  return verdict(c, `build job SUCCESS, App published, ${nums.filter((n) => n > 0).length} non-zero chart values`);
}, API_ONLY);

step('REQ-1478', async ({ page }) => {
  const c = checks(); const posts = [];
  page.on('request', (q) => { if (q.method() === 'POST' && /\/api\/run(\/check)?$/.test(new URL(q.url()).pathname)) posts.push(new URL(q.url()).pathname); });
  await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  const name = page.getByPlaceholder(/Contoso|Acme/).first();
  c.ok(await name.count() > 0, 'no Business Name input on the Launch page');
  await name.fill('');
  const start = page.getByRole('button', { name: /^Start run/ }).first();
  await start.click({ timeout: 5000, force: true }).catch(() => {}); await settle(page, 1500);
  const shown = await page.locator('#launch-block, [role=alert], [data-launch-block]').allInnerTexts().then((l) => l.join(' ')).catch(() => '');
  c.ok(/Business Name/i.test(shown) || /Business Name is required/i.test(await body(page)), `no Business Name required message shown: "${trim(shown, 100)}"`);
  c.ok(posts.length === 0, `a run request was sent with an empty Business Name: ${posts.join(',')}`);
  await name.fill('Walk Row 1478'); await settle(page, 800);
  c.ok(await name.inputValue() === 'Walk Row 1478', 'typed Business Name did not stay in the field');
  const after = await page.locator('#launch-block, [data-launch-block]').allInnerTexts().then((l) => l.join(' ')).catch(() => '');
  c.ok(!/Enter a Business Name|Business Name is required/i.test(after), `required message still shown after typing a name: "${trim(after, 100)}"`);
  return verdict(c, 'empty name: no run request, required message shown; typed name kept and message cleared');
}, API_ONLY);

step('REQ-1482', async () => {
  const c = checks(); const why = need('groupby-run', '<Build MVP job run id started with explicit group_by customer_name> is required');
  if (why) return blocked(why);
  const r = await runText(a['groupby-run']);
  c.ok(r.run.status === 200, `run read http ${r.run.status}`);
  c.ok(!/group_by is .*requires? all|this use case requires all/i.test(r.text), `notebook rejected the explicit group_by: "${trim((/group_by is[^.]{0,120}/i.exec(r.text) || [])[0], 120)}"`);
  c.ok(r.run.json?.result_state === 'SUCCESS' || /group_by|mismatch|does not match/i.test(r.text), `build state ${r.state} with no plain mismatch message`);
  return verdict(c, `no group_by rejection; build ${r.state}`);
}, API_ONLY);

step('REQ-1483', async () => {
  const c = checks(); const why = need('discover-run', '<completed Discover run id> is required');
  if (why) return blocked(why);
  const r = await runText(a['discover-run']);
  c.ok(r.run.status === 200, `run read http ${r.run.status}`);
  c.ok(!/TypeError[^.]{0,40}float\(\)?|float\(None\)|inspire_record_denominator[^.]{0,80}TypeError/i.test(r.text), `TypeError float(None) from inspire_record_denominator: "${trim((/.{0,60}float\(None\).{0,40}/.exec(r.text) || [])[0], 120)}"`);
  c.ok(r.run.json?.result_state === 'SUCCESS', `Discover run ended ${r.state}`);
  return verdict(c, `Discover run ${r.state}, no float(None) TypeError`);
}, API_ONLY);

step('REQ-1485', async () => {
  const c = checks(); const id = a['nb-run'] || a['discover-run'];
  if (!id) return blocked('--nb-run <generated use case notebook run id> (or --discover-run) is required');
  const r = await runText(id);
  c.ok(r.run.status === 200, `run read http ${r.run.status}`);
  c.ok(!/SyntaxError|unterminated f-string/i.test(r.text), `SyntaxError in generated notebook: "${trim((/.{0,40}(SyntaxError|unterminated f-string).{0,60}/i.exec(r.text) || [])[0], 120)}"`);
  c.ok(!/CANNOT_DETERMINE_TYPE/.test(r.text), 'PySpark CANNOT_DETERMINE_TYPE in generated notebook');
  c.ok(r.run.json?.result_state === 'SUCCESS', `notebook run ended ${r.state}`);
  return verdict(c, `notebook run ${r.state}, no SyntaxError or CANNOT_DETERMINE_TYPE`);
}, API_ONLY);

step('REQ-1533', async ({ page }) => {
  const c = checks(); const sid = await session(); if (!sid) return blocked('no shared session to open');
  const seen = []; page.on('response', (r) => { if (/value\/case-plan/.test(r.url())) seen.push(`${r.request().method()} ${r.status()}`); });
  await reviewPage(page);
  const uc = await useCase(page);
  const d = page.locator('[role=dialog]');
  await page.locator(`[data-row-key="${uc}"]`).first().click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click({ timeout: 20000 }).catch(() => {});
  await d.first().waitFor({ timeout: 20000 }).catch(() => {}); await page.waitForTimeout(8000);
  c.ok(await d.count() > 0, 'the Value dialog did not open');
  c.ok(seen.some((x) => x === 'POST 200'), `POST value/case-plan did not answer 200: ${seen.join(', ') || 'no request'}`);
  c.ok(!seen.some((x) => /POST 40[13]/.test(x)), `case-plan refused: ${seen.join(', ')}`);
  c.ok((await d.first().innerText().catch(() => '')).trim().length > 60 && await d.locator('[role=alert]').count() === 0, 'no plan shown in the dialog or an error alert is shown');
  return verdict(c, `case-plan ${seen.join(', ')}, plan shown`);
}, API_ONLY);

step('REQ-1558', async ({ page }) => {
  const c = checks(); const sid = await session(); if (!sid) return blocked('no Discover session to read');
  const d = (await appGet(APP, '/api/defaults')).json || {};
  const st = await appGet(APP, `/api/inspire/steps?inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(a.warehouse || d.warehouseId || '')}&session_id=${sid}`);
  const rows = (st.json?.steps || []).filter((x) => x.last_updated).sort((p, q) => Date.parse(p.last_updated) - Date.parse(q.last_updated));
  if (!rows.length) return blocked(`no step rows for session ${sid} (http ${st.status})`);
  const dv = rows.findIndex((x) => /Valuing the Shortlisted|Deep Value/i.test(`${x.step_name} ${x.sub_step_name} ${x.message}`));
  c.ok(dv >= 0, 'no progress step names deep value (Valuing the Shortlisted Use Cases)');
  if (dv >= 0) {
    const tail = rows.slice(dv); let gap = 0;
    for (let i = 1; i < tail.length; i += 1) gap = Math.max(gap, Date.parse(tail[i].last_updated) - Date.parse(tail[i - 1].last_updated));
    c.ok(tail.length > 1, 'only one progress step written for deep value');
    c.ok(gap <= 300000, `a gap of ${Math.round(gap / 60000)} min between progress steps`);
  }
  await page.goto(`${APP}/#/monitor/${sid}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  c.ok(/Valuing the Shortlisted|Deep Value/i.test(await body(page)), 'Monitor does not name the deep value stage');
  return verdict(c, `${rows.length} step rows, deep value named, no gap over 5 min, Monitor names it`);
}, API_ONLY);

step('REQ-1571', async ({ page }) => {
  const c = checks(); const sid = await session(); if (!sid) return blocked('no session to open');
  const totals = [];
  for (let i = 0; i < 4; i += 1) {
    await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); if (i) await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-run-value]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 6000);
    totals.push((await page.locator('[data-run-value]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim());
  }
  c.ok(totals.every(Boolean), `value at stake not shown in ${totals.filter((x) => !x).length} of 4 loads`);
  const nums = totals.map((t) => (/\$?[\d.,]+\s?[KMB]?/.exec(t) || [''])[0].trim());
  c.ok(new Set(nums).size === 1, `value at stake changed across reloads: ${nums.join(' | ')}`);
  return verdict(c, `total ${nums[0]} on 4 loads (first plus 3 reloads)`);
}, API_ONLY);

step('REQ-1572', async ({ page }) => {
  const c = checks(); const sid = await session(); const uc = await useCase(page);
  if (!sid || !uc) return blocked('no session or use case');
  await reviewPage(page); const head = await body(page);
  const n = Number((/(\d+) reviewed calculations?/i.exec(head) || [])[1] ?? NaN);
  if (!Number.isFinite(n)) return blocked('Review header shows no reviewed-calculations count');
  if (n !== 0) return blocked(`session has ${n} reviewed calculations; this row needs a session with 0`);
  await page.locator(`[data-row-key="${uc}"]`).first().click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click({ timeout: 20000 }).catch(() => {});
  const d = page.locator('[role=dialog]').first(); await d.waitFor({ timeout: 20000 }).catch(() => {}); await settle(page, 3000);
  const t = await d.innerText().catch(() => '');
  c.ok(t.length > 0, 'the Build MVP wizard did not open');
  c.ok(!/reviewed/i.test(t), `wizard labels a value Reviewed while the header says 0 reviewed calculations: "${trim((/.{0,40}reviewed.{0,40}/i.exec(t) || [])[0], 100)}"`);
  return verdict(c, 'header 0 reviewed calculations; no Reviewed label in the wizard');
}, API_ONLY);

step('REQ-1573', async () => {
  const c = checks(); const why = need('discover-run', '<Discover run id started after the in-app upgrade from rc.8> is required');
  if (why) return blocked(why);
  const r = await runText(a['discover-run']);
  c.ok(r.run.status === 200, `run read http ${r.run.status}`);
  c.ok(!/ENOENT|inspire_discover[^ ]* (was )?not found|No such file/i.test(r.text), `notebook not found: "${trim((/.{0,60}(ENOENT|No such file|not found).{0,60}/i.exec(r.text) || [])[0], 120)}"`);
  c.ok(r.tasks.some((t) => /inspire_discover/.test(t.notebook_path || '')), `no task ran inspire_discover (paths: ${r.tasks.map((t) => t.notebook_path).join(', ')})`);
  c.ok(!['INTERNAL_ERROR'].includes(r.run.json?.life_cycle_state), `Discover run ${r.state}`);
  return verdict(c, `Discover started on the upgraded install: ${r.state}, inspire_discover found`);
}, API_ONLY);

step('REQ-1589', async ({ page }) => {
  const c = checks(); const seen = []; let started = null;
  page.on('response', async (r) => { if (/\/api\/demo-data\/start/.test(r.url())) { const t = await r.text().catch(() => ''); let j = null; try { j = JSON.parse(t); } catch { /* not json */ } seen.push({ status: r.status(), json: j }); if (j) started = j; } });
  await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  await page.getByRole('button', { name: /Start New Discovery/ }).first().click({ timeout: 20000 });
  await page.locator('[data-wiz-no-data]').first().click({ timeout: 20000 });
  await settle(page, 1500);
  const name = page.getByPlaceholder(/Contoso|Acme/).first(); if (await name.count()) await name.fill('Walk Sample');
  await page.getByRole('button', { name: /Generate data/ }).first().click({ timeout: 20000 });
  await page.waitForTimeout(15000);
  c.ok(seen.length > 0, 'POST /api/demo-data/start was never sent');
  c.ok(seen.every((x) => x.status === 200), `POST /api/demo-data/start answered ${seen.map((x) => x.status).join(',')}`);
  c.ok(seen.every((x) => x.json), 'the response was not JSON');
  const t = await body(page);
  c.ok(!/is not valid JSON|Unexpected token/i.test(t), `the page shows a JSON parse error: "${trim((/.{0,30}(not valid JSON|Unexpected token).{0,30}/i.exec(t) || [])[0], 80)}"`);
  c.ok(!!(started?.inspire_run_id || started?.run_id || started?.session_id), 'no run id in the response: the run did not start');
  demo.run = String(started?.inspire_run_id || started?.run_id || demo.run || ''); demo.session = String(started?.session_id || '');
  return verdict(c, `POST /api/demo-data/start 200 JSON, run ${demo.run} started`);
}, { ...API_ONLY, expectedBad: [] });

step('REQ-1591', async ({ page }) => {
  const c = checks(); const id = demo.run || a['demo-run'];
  if (!id) return blocked('no sample-data run id: REQ-1589 did not start one and --demo-run is not given');
  const run = await appGet(APP, `/api/run/${id}`); const out = await appGet(APP, `/api/run/${id}/output`);
  c.ok(run.status === 200, `GET /api/run/${id} answered ${run.status}`);
  c.ok(out.status === 200, `GET /api/run/${id}/output answered ${out.status}`);
  const sid = demo.session || a['demo-session'] || String(run.json?.session_id || '');
  await page.goto(`${APP}/#/monitor/${sid}/${id}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  const t = await body(page);
  c.ok(!/not recorded|unrecorded|cannot read this run|do not have access/i.test(t), `Monitor shows the run unrecorded: "${trim((/.{0,40}(not recorded|unrecorded|cannot read this run|do not have access).{0,40}/i.exec(t) || [])[0], 100)}"`);
  const rule = await page.getByRole('button', { name: /Cancel|Run again|Rerun/i }).count();
  c.ok(rule > 0, 'Monitor offers no cancel or run again control');
  if (process.env.WALK_NONMANAGER_TOKEN) {
    const r = await fetch(`${APP}/api/run/${id}`, { headers: { Authorization: `Bearer ${process.env.WALK_NONMANAGER_TOKEN}` } });
    c.ok(r.status === 200, `non-manager read of the run answered ${r.status}`);
  }
  return verdict(c, `run ${id} recorded (200 and 200), Monitor shows it, cancel or run again offered`);
}, API_ONLY);

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  await runSteps(STEPS, { name: 'new2' });
}
