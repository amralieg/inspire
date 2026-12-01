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

test('runs#27 / results#1: one filled Build MVP in the view, the others outlined; Generate docs is a text link; Calculate value is outlined', async () => {
  const { page, rows } = await openReview();
  const probe = (r) => r.evaluate((e) => {
    const bg = (el) => (el ? getComputedStyle(el).backgroundColor : null);
    const build = [...e.querySelectorAll('button')].find((b) => /Build MVP/.test(b.textContent));
    const docs = [...e.querySelectorAll('button')].find((b) => /Generate docs/.test(b.textContent));
    const calc = e.querySelector('[data-value-calculate]');
    const clear = (c) => !c || c === 'rgba(0, 0, 0, 0)';
    return { build: bg(build), docsBorder: docs ? getComputedStyle(docs).borderTopWidth : null, calc: calc ? bg(calc) : null, clearBuild: clear(bg(build)), built: [...e.querySelectorAll('button')].some((b) => /Open MVP/.test(b.textContent)) };
  });
  const n = await rows.count();
  let filledBuild = 0;
  for (let i = 0; i < n; i++) {
    const p = await probe(rows.nth(i));
    if (p.build && p.build !== 'rgb(255, 255, 255)' && !p.clearBuild && /^rgb\(2[0-9]{2}|^rgb\(1[89]/.test(p.build) && p.build !== 'rgb(249, 250, 251)') filledBuild += 1;
    // results#17: on a built row Generate docs is outlined, so only the other rows keep the text link.
    if (p.docsBorder != null && !p.built) assert.equal(p.docsBorder, '0px', `row ${i}: Generate docs is a text link, not a bordered button`);
    if (p.calc) assert.notEqual(p.calc, (await probe(rows.nth(0))).build, 'Calculate value is not the filled primary');
  }
  assert.ok(filledBuild <= 1, `at most one filled Build MVP, got ${filledBuild}`);
  await page.close();
});

test('runs#30: every row keeps the ROI column, a dash when empty', async () => {
  const { page, rows } = await openReview();
  const n = await rows.count();
  for (let i = 0; i < n; i++) {
    const has = await rows.nth(i).locator('[data-roi-box], [data-roi-empty]').count();
    assert.equal(has, 1, `row ${i} has an ROI cell or its dash placeholder`);
  }
  assert.match(await rows.nth(1).locator('[data-roi-empty]').innerText(), /[–-]/);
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

test('value#9 / value#10: a calculated value tile is neutral with the amount in ink', async () => {
  const ui = await openUi('results', REVIEW_STATE, '', { mount: mountValue });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  const box = ui.page.locator('[data-use-case-row][data-use-case-no="N01-U01"] [data-value-yearly]');
  await box.waitFor({ timeout: 15000 });
  const p = await box.evaluate((e) => { const a = e.querySelector('[data-value-amount]'); return { bg: getComputedStyle(e).backgroundColor, ink: getComputedStyle(a).color }; });
  const ch = (s) => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  assert.ok(!(ch(p.bg)[0] > ch(p.bg)[1] + 60), `tile is not red: ${p.bg}`);
  assert.ok(ch(p.ink).every((v) => v < 100), `amount is dark ink: ${p.ink}`);
  await ui.close();
});
