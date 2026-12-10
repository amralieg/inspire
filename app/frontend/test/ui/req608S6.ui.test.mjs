// REQ-608 S6 chunk 1: Review row findings runs#27, runs#30, results#1, results#2, results#7.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const none = { status: 'none', verb: null, amount: null, currency: null };
const TOTALS = { run: { totals: [], n: 6, n_calculated: 0, n_estimated: 0, n_none: 6, by_verb: [] }, use_cases: {} };
function mount(app, value = false) {
  if (value) {
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ run: { ...TOTALS.run, n_calculated: 1, totals: [{ currency: 'USD', amount: 2000000, calculated: 2000000, estimated: 0 }] }, use_cases: { 'N01-U01': { status: 'calculated', verb: 'REDUCE COST', amount: 2000000, currency: 'USD' } } }));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: { 'N01-U01': ANSWER } }));
  }
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
  app.get('/api/inspire/implement/usecase-assets', (_req, res) => res.json({ use_cases: {} }));
}
async function openReview() {
  const ui = await openUi('results', REVIEW_STATE, '', { mount });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  const list = ui.page.getByRole('region', { name: 'Use case list' });
  await list.locator('[data-use-case-row]').nth(1).waitFor({ timeout: 15000 });
  return { ui, page: ui.page, rows: list.locator('[data-use-case-row]') };
}

test('runs#27 / results#1: one filled Build MVP in the view, the others outlined; Generate docs is a real button styled like Build MVP (REQ-661); Calculate value is outlined', async () => {
  const { page, rows } = await openReview();
  const probe = (r) => r.evaluate((e) => {
    const bg = (el) => (el ? getComputedStyle(el).backgroundColor : null);
    const build = [...e.querySelectorAll('button')].find((b) => /Build MVP/.test(b.textContent));
    const docs = [...e.querySelectorAll('button')].find((b) => /Generate docs/.test(b.textContent));
    const calc = e.querySelector('[data-value-calculate]');
    const clear = (c) => !c || c === 'rgba(0, 0, 0, 0)';
    return { build: bg(build), docsBorder: docs ? getComputedStyle(docs).borderTopWidth : null, docsH: docs ? docs.getBoundingClientRect().height : null, buildH: (([...e.querySelectorAll('button')].find((b) => /MVP/.test(b.textContent))) || { getBoundingClientRect: () => ({ height: null }) }).getBoundingClientRect().height, docsLine: docs ? getComputedStyle(docs).textDecorationLine : null, calc: calc ? bg(calc) : null, clearBuild: clear(bg(build)), built: [...e.querySelectorAll('button')].some((b) => /Open MVP/.test(b.textContent)) };
  });
  const n = await rows.count();
  let filledBuild = 0;
  for (let i = 0; i < n; i++) {
    const p = await probe(rows.nth(i));
    if (p.build && p.build !== 'rgb(255, 255, 255)' && !p.clearBuild && /^rgb\(2[0-9]{2}|^rgb\(1[89]/.test(p.build) && p.build !== 'rgb(249, 250, 251)') filledBuild += 1;
    // REQ-661 (supersedes REQ-608 results#1 "text link"): on every row Generate docs is a bordered button the size of Build MVP.
    if (p.docsBorder != null) {
      assert.notEqual(p.docsBorder, '0px', `row ${i}: REQ-661 Generate docs is a bordered button, not a text link`);
      assert.ok(p.buildH != null && Math.abs(p.docsH - p.buildH) <= 1, `row ${i}: REQ-661 Generate docs is as tall as Build MVP (${p.docsH} vs ${p.buildH})`);
      assert.notEqual(p.docsLine, 'underline', `row ${i}: REQ-661 Generate docs is not underlined like a link`);
    }
    if (p.calc) assert.notEqual(p.calc, (await probe(rows.nth(0))).build, 'Calculate value is not the filled primary');
  }
  assert.ok(filledBuild <= 1, `at most one filled Build MVP, got ${filledBuild}`);
  await page.close();
});

test('runs#30 (REQ-780): no row shows an ROI box, an empty-state word or "ROI" text', async () => {
  const { page, rows } = await openReview();
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    assert.equal(await rows.nth(i).locator('[data-roi-box], [data-roi-empty]').count(), 0, `row ${i} has no ROI cell`);
    assert.doesNotMatch(await rows.nth(i).innerText(), /\bROI\b/i);
  }
  await page.close();
});

test('results#2: a row with no score says "Not scored"', async () => {
  const { page, rows } = await openReview();
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i);
    const scored = await r.locator('[data-score-box]').count();
    assert.ok(scored >= 1, `row ${i} has a score box`);
    const text = await r.locator('[data-score-box]').first().innerText();
    assert.ok(/\d\.\d/.test(text) || /Not scored/.test(text), `row ${i}: ${text}`);
  }
  await page.close();
});

test('results#7: heart, archive and rename hit areas are at least 24x24', async () => {
  const { page, rows } = await openReview();
  const r = rows.nth(0);
  const sizes = await r.evaluate((e) => [e.querySelector('[aria-pressed]'), e.querySelector('[data-row-archive]'), e.querySelector('button[aria-label*="ename"]')].filter(Boolean)
    .map((b) => { const q = b.getBoundingClientRect(); return [b.getAttribute('aria-label') || b.title, q.width, q.height]; }));
  assert.ok(sizes.length >= 2, JSON.stringify(sizes));
  for (const [name, w, h] of sizes) assert.ok(w >= 24 && h >= 24, `${name} is ${w}x${h}`);
  await page.close();
});

test('results#14: the Overview side nav has an icon per item', async () => {
  const { page } = await openReview();
  await page.locator('[data-results-nav-item="overview"]').click();
  const items = page.locator('[data-overview-panel]');
  await items.first().waitFor({ timeout: 15000 });
  assert.equal(await items.count(), 2);
  for (let i = 0; i < 2; i++) assert.equal(await items.nth(i).locator('svg').count(), 1, `panel ${i} has an icon`);
  await page.close();
});

// REQ-608 S6 chunk 2: results#8, results#17, implement#9, value#9, value#10.
const PARTS = [{ id: 'data', label: 'Fraud losses avoided', verb: 'REDUCE COST', amount: 2000000, per_group: true, inputs: [{ id: 'records', label: 'fraud cases a year', kind: 'count', value: 2400, source: 'data' }] }];
const YEARLY = { verb: 'REDUCE COST', period: 'Per Year', estimated: false, calculated: true, currency: 'USD', total: { unit: 'USD', amount: 2000000 }, parts: PARTS, case_noun: 'fraud case', attribution_pct: 40, saved_by: 'sara@example.com', saved_at: '2026-11-20T10:42:00Z', version: 3, stale: false };
const ANSWER = { version: 3, answers: { shape: 2, currency: 'USD', attribution_pct: 40, drivers: {}, calculated: true }, yearly: YEARLY, saved_at: '2026-11-20T10:42:00Z', saved_by: 'sara@example.com', stale: false };
const mountValue = (app) => mount(app, true);

test('results#8: a kind or technique chip that does not fit ends in an ellipsis and keeps its tooltip, never a hard cut', async () => {
  const { page, rows } = await openReview();
  const bad = await rows.evaluateAll((all) => all.flatMap((r) => [...r.querySelectorAll('[data-kind-chip], [data-technique-chip]')].filter((c) => {
    const t = c.querySelector('.truncate') || c;
    return t.scrollWidth > t.clientWidth + 1 && (getComputedStyle(t).textOverflow !== 'ellipsis' || !c.title);
  }).map((c) => c.textContent)));
  assert.deepEqual(bad, [], 'no chip is cut without an ellipsis and a tooltip');
  await page.close();
});

test('results#17: Generate docs is an outlined button on built rows, visible next to More', async () => {
  const { page, rows } = await openReview();
  const n = await rows.count();
  let built = 0;
  for (let i = 0; i < n; i++) {
    if (!await rows.nth(i).getByRole('button', { name: /Open MVP/ }).count()) continue;
    built += 1;
    const docs = rows.nth(i).getByRole('button', { name: /(Re-g|G)enerate docs/ });
    assert.equal(await docs.count(), 1, `row ${i}: Generate docs is visible`);
    assert.notEqual(await docs.evaluate((e) => getComputedStyle(e).borderTopWidth), '0px', `row ${i}: Generate docs is outlined`);
  }
  assert.ok(built > 0, 'the fixture has a built row');
  await page.close();
});

test('implement#9: the Calculate value tile is outlined, not the filled red', async () => {
  const { page, rows } = await openReview();
  const bg = await rows.first().locator('[data-value-calculate]').evaluate((e) => getComputedStyle(e).backgroundColor);
  const [r, g] = (bg.match(/[\d.]+/g) || []).map(Number);
  assert.ok(!(r > g + 60), `tile is not red: ${bg}`);
  await page.close();
});

test('value#9 / value#10: a calculated value tile is red with the amount in ink', async () => {
  const ui = await openUi('results', REVIEW_STATE, '', { mount: mountValue });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  const box = ui.page.locator('[data-use-case-row][data-use-case-no="N01-U01"] [data-value-yearly]');
  await box.waitFor({ timeout: 15000 });
  const p = await box.evaluate((e) => { const a = e.querySelector('[data-value-amount]'); return { bg: getComputedStyle(e).backgroundColor, ink: getComputedStyle(a).color }; });
  const ch = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  assert.ok(ch(p.bg)[0] > ch(p.bg)[1] + 60, `tile is red (REQ-631): ${p.bg}`);
  assert.ok(ch(p.ink).every((v) => v < 100), `amount is dark ink: ${p.ink}`);
  await ui.close();
});

// REQ-608 S7 chunk 2: runs#21, runs#22, runs#17, runs#15, runs#19 (Monitor).
const MIN = 60 * 1000;
const agoIso = (ms) => new Date(Date.now() - ms).toISOString();
const S7_STEP = (stage, status, n, extra = {}) => ({ step_id: String(n), session_id: '42', stage_name: stage, step_name: `${stage} step`, sub_step_name: '', status, message: '',
  progress_increment: 5, last_updated: agoIso((60 - n) * MIN), result_json: {}, ...extra });
const S7_END = { life_cycle_state: 'TERMINATED', start_time: Date.now() - 60 * MIN, end_time: Date.now() - MIN, tasks: [] };
function monitorMount({ steps = [], run = S7_END, processing = 'done', stop = false, calls = {} } = {}) {
  return (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', create_at: agoIso(60 * MIN),
      completed_percent: run.result_state === 'SUCCESS' ? 100 : 50, completed_on: run.result_state === 'SUCCESS' ? agoIso(MIN) : null, last_updated: agoIso(MIN), processing_status: processing } }));
    app.get('/api/inspire/steps', (req, res) => res.json({ steps: req.query.since ? [] : steps }));
    app.post('/api/inspire/ack', (_req, res) => res.json({ success: true }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.post('/api/run/777/cancel', (_req, res) => { calls.posts = (calls.posts || 0) + 1; res.json({ ok: true }); });
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', run_page_url: 'https://workspace.example.com/#job/1/run/777', ...run }));
  };
}

test('runs#21: the Every step card shows no error count when the page has no error panel', async () => {
  const steps = [S7_STEP('Setup', 'ended_success', 1), S7_STEP('Data Preparation', 'ended_error', 2, { message: 'The read failed' })];
  const ui = await openUi('monitor', {}, '', { mount: monitorMount({ steps, run: { ...S7_END, result_state: 'CANCELED' } }) });
  try {
    const card = ui.page.getByRole('button', { name: /Every step/ });
    await card.waitFor({ timeout: 20000 });
    assert.doesNotMatch(await card.innerText(), /\berrors?\b/);
  } finally { await ui.close(); }
});

test('runs#22: a completed run with no use cases says none were written, not "Waiting for the first step"', async () => {
  const steps = [S7_STEP('Setup', 'ended_success', 1)];
  const ui = await openUi('monitor', {}, '', { mount: monitorMount({ steps, run: { ...S7_END, result_state: 'SUCCESS' } }) });
  try {
    await ui.page.getByText('No use cases were written.', { exact: false }).first().waitFor({ timeout: 20000 });
    assert.equal(await ui.page.getByText('Waiting for the first step').count(), 0);
  } finally { await ui.close(); }
});

test('runs#17: every stepper label stays on one line and "(skipped)" sits under its label', async () => {
  const steps = [S7_STEP('Setup', 'ended_success', 1), S7_STEP('Business Understanding', 'ended_success', 2), S7_STEP('Data Preparation', 'ended_success', 3)];
  const ui = await openUi('monitor', {}, '', { mount: monitorMount({ steps, run: { ...S7_END, result_state: 'SUCCESS' } }) });
  try {
    await ui.page.setViewportSize({ width: 1440, height: 900 });
    await ui.page.locator('[data-run-stepper] [data-state="skipped"]').first().waitFor({ timeout: 20000 });
    const got = await ui.page.evaluate(() => [...document.querySelectorAll('[data-run-stepper] [data-run-step]')].map((li) => {
      const label = li.querySelector('span.text-xs'); const sk = li.querySelector('.text-caption');
      const l = label.getBoundingClientRect(); const s = sk?.getBoundingClientRect();
      return { key: li.dataset.runStep, oneLine: l.height < 20, under: s ? s.top >= l.bottom - 1 : null };
    }));
    assert.deepEqual(got.filter((g) => !g.oneLine).map((g) => g.key), []);
    assert.deepEqual(got.filter((g) => g.under === false).map((g) => g.key), []);
    assert.ok(got.some((g) => g.under === true), 'a skipped phase shows (skipped)');
  } finally { await ui.close(); }
});

test('runs#15: a failed run offers Open Job Run once, in the header, not again as a card', async () => {
  const ui = await openUi('monitor', {}, '', { mount: monitorMount({ run: { ...S7_END, result_state: 'FAILED', state_message: 'Workload failed' } }) });
  try {
    await ui.page.getByTestId('monitor-failure-choices').waitFor({ timeout: 20000 });
    assert.equal(await ui.page.getByRole('link', { name: /Open Job Run/ }).count(), 1);
    assert.equal(await ui.page.locator('[data-failure-choice]').filter({ hasText: 'Open the run in Databricks' }).count(), 0);
  } finally { await ui.close(); }
});

test('runs#19: after Stop the title says Stopping, not Running', async () => {
  const calls = {};
  const ui = await openUi('monitor', {}, '', { mount: monitorMount({ run: { life_cycle_state: 'RUNNING', start_time: Date.now() - 30 * MIN, tasks: [] }, processing: 'processing', calls }) });
  try {
    await ui.page.getByRole('button', { name: 'Stop this run' }).click();
    await ui.page.getByRole('button', { name: 'Stop the run' }).click();
    await ui.page.getByText('Stopping the run.').waitFor({ timeout: 10000 });
    assert.equal(await ui.page.getByText('Stopping', { exact: true }).count(), 1);
    assert.equal(await ui.page.getByText('Running', { exact: true }).count(), 0);
  } finally { await ui.close(); }
});

// REQ-608 S7 chunk 3: runs#20 (Arriving now example cards), runs#23, #24, #25, #26 (Runs page).
const RUNS7 = [
  { plan_id: 'r-run', session_id: '1', domain: 'Alpha', status: 'running', progress: { done: 3, total: 10 } },
  { plan_id: 'r-def', session_id: '1', domain: 'Beta', status: 'deferred', missing_tables: ['main.x.gone'] },
  { plan_id: 'r-ok', session_id: '1', domain: 'Gamma', status: 'deferred' },
  { plan_id: 'r-fail', session_id: '1', domain: 'Delta', status: 'failed' },
  { plan_id: 'r-done', session_id: '1', domain: 'Epsilon', status: 'done' },
];
const mountRuns7 = (app) => app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: RUNS7, cache: {} }));
const row7 = (page, id) => page.locator(`[data-run-row="${id}"]`);

test('runs#20: the example cards under Arriving now say they are not a result', async () => {
  const ui = await openUi('monitor', {}, '', { mount: monitorMount({ steps: [S7_STEP('Setup', 'started', 1)], run: { life_cycle_state: 'RUNNING', start_time: Date.now() - MIN, tasks: [] }, processing: 'processing' }) });
  try {
    const card = ui.page.locator('[data-placeholder-use-case]').first();
    await card.waitFor({ timeout: 20000 });
    assert.match(await card.locator('xpath=..').innerText(), /Example, not a result/i);
  } finally { await ui.close(); }
});

test('runs#23: the progress and action columns sit at the same x in every group', async () => {
  const ui = await openUi('runs', {}, '', { mount: mountRuns7 });
  try {
    await row7(ui.page, 'r-run').waitFor({ timeout: 15000 });
    const measure = (ids) => ui.page.evaluate((list) => list.map((id) => {
      const r = document.querySelector(`[data-run-row="${id}"]`);
      const left = (el) => Math.round(el.getBoundingClientRect().left);
      return { bar: left(r.querySelector('[role=progressbar]')), open: left([...r.querySelectorAll('button')].find((b) => b.textContent === 'Open')) };
    }), ids);
    const active = await measure(['r-run', 'r-fail', 'r-done']);
    await ui.page.locator('[data-runs-tab="deferred"]').click(); // REQ-648: the deferred runs sit on their own tab
    await row7(ui.page, 'r-def').waitFor({ timeout: 15000 });
    const xs = [active[0], ...(await measure(['r-def'])), active[1], active[2]];
    assert.equal(new Set(xs.map((x) => x.bar)).size, 1, JSON.stringify(xs));
    assert.equal(new Set(xs.map((x) => x.open)).size, 1, JSON.stringify(xs));
  } finally { await ui.close(); }
});

test('runs#24 / #25 / #26: buttons run Open, Cancel, Start; Start is off with missing tables; a failed run offers Run again', async () => {
  const ui = await openUi('runs', {}, '', { mount: mountRuns7 });
  try {
    await row7(ui.page, 'r-fail').waitFor({ timeout: 15000 });
    const names = (id) => row7(ui.page, id).locator('button').allInnerTexts();
    // RUN-2 (Amr, 9 Dec): archive/delete added
    assert.deepEqual(await names('r-fail'), ['Open', 'Run again', 'Archive', 'Delete']);
    assert.deepEqual(await names('r-done'), ['Open', 'Archive', 'Delete']);
    await ui.page.locator('[data-runs-tab="deferred"]').click(); // REQ-648: the deferred runs sit on their own tab
    await row7(ui.page, 'r-def').waitFor({ timeout: 15000 });
    assert.deepEqual(await names('r-ok'), ['Open', 'Cancel', 'Start', 'Delete']);
    const start = row7(ui.page, 'r-def').getByRole('button', { name: 'Start' });
    assert.equal(await start.isDisabled(), true);
    assert.match(await row7(ui.page, 'r-def').innerText(), /Missing tables: main\.x\.gone/);
    assert.equal(await row7(ui.page, 'r-ok').getByRole('button', { name: 'Start' }).isDisabled(), false);
  } finally { await ui.close(); }
});
