// FX-58 (REQ-467): one click on a card calculates its value. No bulk bar, no global progress; four run at once, the rest wait.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { PLAN } from './valueWizardSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const APP_DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const IDS = ['N01-U01', 'N01-U02', 'N01-U03', 'N01-U04', 'N02-U01', 'N02-U02'];
const AMOUNT = 1500000;
// Every use case names a table, so a click never skips.
const RESULTS = { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => ({ ...u, 'Tables Involved': u['Tables Involved'] || 'main.sales.orders' })) })) };
const yearlyOf = (amount, calculated) => ({ verb: 'REDUCE COST', period: 'Per Year', estimated: !calculated, calculated, currency: 'USD', total: { unit: 'USD', amount }, parts: [],
  groups: { grouping_label: 'By region', covered: 3, of: 3 }, case_noun: 'case', attribution_pct: 100 });

// state: { hold, plans: [{ id, res }], check: { <id>: amount }, failOnce: { <id>: true }, saved: { <id>: body } }. A held plan is answered by releasePlan(id).
function mount(state) {
  state.plans = [];
  state.saved = {};
  state.started = [];
  state.releasePlan = (id) => {
    const at = state.plans.findIndex((e) => e.id === id);
    if (at < 0) return;
    const [e] = state.plans.splice(at, 1);
    const amount = state.check?.[id];
    e.res.json({ plan: amount ? { ...PLAN, value_check: { amount, low: 100000, high: 100000000 } } : PLAN });
  };
  return (app) => {
    app.get('/api/defaults', (_req, res) => res.json(APP_DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
    app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
    app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
    app.get('/api/inspire/value/totals', (_req, res) => {
      const done = Object.keys(state.saved).length;
      res.json({ run: { totals: done ? [{ currency: 'USD', amount: done * AMOUNT }] : [], n: IDS.length, n_calculated: done, n_estimated: 0, n_none: IDS.length - done, by_verb: [] }, use_cases: {} });
    });
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: Object.fromEntries(Object.entries(state.saved).map(([id, b]) => [id, { version: 1, answers: b.answers, yearly: yearlyOf(state.check?.[id] || AMOUNT, !state.check?.[id]), stale: false }])) }));
    app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
    app.post('/api/inspire/value/case-plan', (req, res) => {
      const id = req.body.use_case_id;
      state.started.push(id);
      if (state.failOnce?.[id]) { state.failOnce[id] = false; return res.status(500).json({ error: 'The plan service is down.' }); }
      state.plans.push({ id, res });
      if (!state.hold) state.releasePlan(id);
    });
    app.put('/api/inspire/value/answers', (req, res) => {
      const id = req.body.use_case_id;
      state.saved[id] = req.body;
      res.json({ version: 1, yearly: yearlyOf(state.check?.[id] || AMOUNT, !state.check?.[id]), disclaimer: 'x' });
    });
  };
}

async function open(state) {
  const ui = await openUi('app', { ...REVIEW_STATE, results: RESULTS, knownRuns: ['42'] }, '&review=42', { mount: mount(state) });
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[aria-expanded]').first().waitFor({ timeout: 20000 });
  return ui;
}
const card = (page, id) => page.locator(`[data-use-case-no="${id}"]`);
const clickCalc = (page, id) => card(page, id).locator('[data-value-calculate]').click();
const text = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();
const poll = async (check, what, timeout = 15000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
};
const glows = (page, id) => card(page, id).locator('[data-value-calculating="on"]').count().then((n) => n > 0);

test('1: a click starts the calculation with no dialog; the box glows and reads Calculating value…', async () => {
  const state = { hold: true };
  const ui = await open(state);
  const { page } = ui;
  try {
    await clickCalc(page, 'N01-U01');
    await poll(() => state.plans.length === 1, 'the case plan is asked for');
    assert.equal(await page.getByRole('dialog').count(), 0, 'no dialog opens');
    await poll(() => glows(page, 'N01-U01'), 'the box glows');
    assert.match(await text(card(page, 'N01-U01').locator('[data-value-calculating="on"]')), /Calculating value…/);
    state.releasePlan('N01-U01');
    await card(page, 'N01-U01').locator('[data-value-yearly]').waitFor({ timeout: 15000 });
    assert.equal(await glows(page, 'N01-U01'), false);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('2: six clicks: four glow, two wait; all six end with a value; the header run value updates', async () => {
  const state = { hold: true };
  const ui = await open(state);
  const { page } = ui;
  try {
    for (const id of IDS) await clickCalc(page, id);
    await poll(() => state.plans.length === 4, 'four case plans open');
    const on = [];
    const waiting = [];
    for (const id of IDS) {
      if (await glows(page, id)) on.push(id);
      else if (/^Waiting$/.test(await text(card(page, id).locator('[data-value-box]')))) waiting.push(id);
    }
    assert.equal(on.length, 4, `four glow (${on})`);
    assert.equal(waiting.length, 2, `two wait (${waiting})`);
    assert.equal(state.started.length, 4, 'only four started');
    while (Object.keys(state.saved).length < 6) {
      for (const { id } of [...state.plans]) state.releasePlan(id);
      await new Promise((r) => setTimeout(r, 100));
    }
    for (const id of IDS) await card(page, id).locator('[data-value-yearly]').waitFor({ timeout: 15000 });
    const header = page.locator('[data-run-header-value] [data-run-value-total]');
    await poll(async () => /9M/.test(await text(header)), 'the header run value reads 6 x 1.5M');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('3: no bulk bar, no select all, no top bar, no background bar, no bulk modal', async () => {
  const state = { hold: true };
  const ui = await open(state);
  const { page } = ui;
  try {
    for (const id of IDS.slice(0, 5)) await clickCalc(page, id);
    await poll(() => state.plans.length === 4, 'a run is going');
    const body = await text(page.locator('body'));
    assert.ok(!body.includes('Select all'), 'Select all');
    assert.ok(!body.includes('Calculate value for'), 'Calculate value for N');
    assert.equal(await page.locator('[data-bulk-top], [data-bulk-bg], [data-value-bulk-bar], [data-use-case-select]').count(), 0);
    assert.equal(await page.getByRole('dialog', { name: 'Calculating value' }).count(), 0);
    assert.equal(await page.getByRole('checkbox', { name: /^Select / }).count(), 0);
  } finally { await ui.close(); }
});

test('4: the pencil opens the edit dialog with the saved answers; an out-of-range value shows the Check note', async () => {
  const state = { hold: false, check: { 'N01-U02': 23400 } };
  const ui = await open(state);
  const { page } = ui;
  try {
    await clickCalc(page, 'N01-U01');
    await card(page, 'N01-U01').locator('[data-value-yearly]').waitFor({ timeout: 15000 });
    await card(page, 'N01-U01').locator('[data-value-edit]').click();
    await page.getByRole('dialog', { name: 'Calculate value at stake' }).waitFor({ timeout: 5000 });
    assert.ok(state.saved['N01-U01'], 'the answers were saved');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog', { name: 'Calculate value at stake' }).waitFor({ state: 'detached', timeout: 5000 });
    await clickCalc(page, 'N01-U02');
    const note = card(page, 'N01-U02').locator('[data-value-box-range]');
    await note.waitFor({ timeout: 15000 });
    assert.match(await text(note), /Check this value: .* is outside the usual 100K-100M range/);
    await card(page, 'N01-U02').locator('[data-value-edit]').waitFor();
  } finally { await ui.close(); }
});

test('5: a failed one shows its reason and Retry on its box; Retry starts it again', async () => {
  const state = { hold: false, failOnce: { 'N01-U03': true } };
  const ui = await open(state);
  const { page } = ui;
  try {
    await clickCalc(page, 'N01-U03');
    const retry = card(page, 'N01-U03').getByRole('button', { name: 'Retry', exact: true });
    await retry.waitFor({ timeout: 15000 });
    await retry.click();
    await card(page, 'N01-U03').locator('[data-value-yearly]').waitFor({ timeout: 15000 });
    assert.equal(state.started.filter((id) => id === 'N01-U03').length, 2);
  } finally { await ui.close(); }
});
