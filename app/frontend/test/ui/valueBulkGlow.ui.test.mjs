// FX-57 (REQ-464): a bulk value run glows on each working card's value box, and a progress bar sits at the top of the Results page.
// Same HTTP-level stubs as valueBulkBackground.ui.test.mjs (case-plan and PUT answers held open).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { PLAN } from './valueWizardSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const APP_DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const AMOUNTS = { 'N01-U02': 1500000, 'N01-U03': 2000000, 'N01-U04': 2500000, 'N02-U01': 3000000 };
const SHOWN = { 'N01-U02': '$1.5M', 'N01-U03': '$2M', 'N01-U04': '$2.5M', 'N02-U01': '$3M' };
const NAMES = ['Predict churn', 'Score upsell', 'Segment shoppers', 'Price elasticity', 'Forecast stock', 'Spot late suppliers'];

// Spot late suppliers (N02-U02) names no table.
const RESULTS = { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => (u.No === 'N02-U02' ? { ...u, 'Tables Involved': '' } : u)) })) };
const yearlyOf = (amount, calculated = false) => ({ verb: 'REDUCE COST', period: 'Per Year', estimated: !calculated, calculated, currency: 'USD', total: { unit: 'USD', amount }, parts: [],
  groups: { grouping_label: 'By region', covered: 3, of: 3 }, case_noun: 'case', attribution_pct: 100 });
const SAVED = { version: 3, answers: { shape: 2, currency: 'USD', attribution_pct: 100, drivers: {}, calculated: true }, yearly: yearlyOf(9000000, true),
  saved_at: '2026-11-20T10:42:00Z', saved_by: 'sara@example.com', stale: false };

// state: { hold, plans: [{ id, res }], puts: [{ id, body, res }], planStatus: { <id>: 500 } }
function mountBulk(state) {
  const answer = (list, id, send) => { const at = list.findIndex((e) => e.id === id); if (at >= 0) { const [e] = list.splice(at, 1); send(e.res); } };
  state.releasePlan = (id) => answer(state.plans, id, (res) => res.json({ plan: PLAN }));
  state.releasePut = (id) => answer(state.puts, id, (res) => res.json({ version: 1, yearly: yearlyOf(AMOUNTS[id] ?? 1000000), disclaimer: 'x' }));
  state.started = [];
  state.putBodies = [];
  return (app) => {
    app.get('/api/defaults', (_req, res) => res.json(APP_DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
    app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
    app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
    app.get('/api/inspire/value/totals', (_req, res) => res.json({ run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] }, use_cases: {} }));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: state.noSaved ? {} : { 'N01-U01': SAVED } }));
    app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
    app.post('/api/inspire/value/case-plan', (req, res) => {
      const id = req.body.use_case_id;
      state.started.push(id);
      if (state.planStatus?.[id]) return res.status(state.planStatus[id]).json({ error: 'The plan service is down.' });
      state.plans.push({ id, res });
      if (!state.hold) state.releasePlan(id);
    });
    app.put('/api/inspire/value/answers', (req, res) => {
      const id = req.body.use_case_id;
      state.putBodies.push(req.body);
      state.puts.push({ id, res });
      if (!state.hold) state.releasePut(id);
    });
  };
}

async function openBulk(state) {
  const ui = await openUi('app', { ...REVIEW_STATE, results: RESULTS, knownRuns: ['42'] }, '&review=42', { mount: mountBulk(state) });
  const list = ui.page.getByRole('region', { name: 'Use case list' });
  await list.locator('[aria-expanded]').first().waitFor({ timeout: 20000 });
  return { ui, page: ui.page };
}
const pick = async (page, names) => { for (const n of names) await page.getByRole('checkbox', { name: `Select ${n}`, exact: true }).check(); };
const text = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();
const poll = async (check, what, timeout = 10000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
};
const IDS = Object.keys(AMOUNTS);
const dialogOf = (page) => page.getByRole('dialog', { name: 'Calculating value' });

const topOf = (page) => page.locator('[data-bulk-top]');
const topText = async (page) => text(topOf(page).locator('[data-bulk-top-text]'));
const glowOf = (page, id) => page.locator(`[data-use-case-no="${id}"] [data-value-calculating="on"]`);
const glowing = async (page, id) => (await glowOf(page, id).count()) > 0;
const RUN3 = ['Score upsell', 'Segment shoppers', 'Price elasticity'];
const ID3 = ['N01-U02', 'N01-U03', 'N01-U04'];

// Three selected, all running: three case plans held open.
async function startThree(extra = {}) {
  const state = { hold: true, plans: [], puts: [], ...extra };
  const { ui, page } = await openBulk(state);
  await pick(page, RUN3);
  await page.getByRole('button', { name: 'Calculate value for 3', exact: true }).click();
  await dialogOf(page).waitFor();
  await poll(() => state.plans.length === 3, 'three case-plan requests open');
  return { state, ui, page };
}

test('1: working cards glow (data-value-calculating), finished ones lose it; the top bar counts N of 3 done', async () => {
  const { state, ui, page } = await startThree();
  try {
    for (const id of ID3) await poll(() => glowing(page, id), `card ${id} glows`);
    await topOf(page).waitFor();
    assert.equal(await topText(page), 'Calculating value: 0 of 3 done · 3 working');
    state.releasePlan('N01-U02');
    await poll(() => state.puts.length === 1, 'one save arrives');
    state.releasePut('N01-U02');
    await poll(async () => (await topText(page)) === 'Calculating value: 1 of 3 done · 2 working', 'the bar says 1 of 3');
    await poll(async () => !(await glowing(page, 'N01-U02')), 'the finished card stops glowing');
    assert.equal(await glowing(page, 'N01-U03'), true);
    assert.equal(await glowing(page, 'N01-U04'), true);
    const meter = topOf(page).getByRole('progressbar');
    assert.equal(await meter.getAttribute('aria-valuenow'), '1');
    assert.equal(await meter.getAttribute('aria-valuemax'), '3');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('2: a waiting card does not glow', async () => {
  const state = { hold: true, plans: [], puts: [], noSaved: true };
  const { ui, page } = await openBulk(state);
  try {
    await pick(page, NAMES.slice(0, 5));
    await page.getByRole('button', { name: 'Calculate value for 5', exact: true }).click();
    await dialogOf(page).waitFor();
    await poll(() => state.plans.length === 4, 'four case-plan requests open');
    const on = [];
    for (const id of ['N01-U01', ...ID3, 'N02-U01']) if (await glowing(page, id)) on.push(id);
    assert.equal(on.length, 4, `four glow, one waits (glowing: ${on})`);
    assert.equal(await dialogOf(page).locator('[data-bulk-state="waiting"]').count(), 1);
    assert.equal(await topText(page), 'Calculating value: 0 of 5 done · 4 working');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('3: Run in background keeps the bar and the glow; Show details opens the panel; Stop starts no new one', async () => {
  const { state, ui, page } = await startThree();
  try {
    await topOf(page).waitFor();
    await dialogOf(page).getByRole('button', { name: 'Run in background', exact: true }).click();
    await dialogOf(page).waitFor({ state: 'detached' });
    await topOf(page).waitFor();
    for (const id of ID3) assert.equal(await glowing(page, id), true, `${id} still glows`);
    await topOf(page).getByRole('button', { name: 'Show details', exact: true }).click();
    await dialogOf(page).waitFor();
    assert.equal(await dialogOf(page).locator('[data-bulk-state="working"]').count(), 3);
    await topOf(page).waitFor();
    await dialogOf(page).getByRole('button', { name: 'Run in background', exact: true }).click();
    await topOf(page).getByRole('button', { name: 'Stop', exact: true }).click();
    const before = state.started.length;
    for (const { id } of [...state.plans]) state.releasePlan(id);
    await poll(() => state.puts.length === 3, 'three saves arrive');
    for (const { id } of [...state.puts]) state.releasePut(id);
    await poll(async () => (await topText(page)).startsWith('Value calculated for 3 of 3'), 'the bar ends with the result');
    assert.equal(state.started.length, before);
    for (const id of ID3) assert.equal(await glowing(page, id), false);
    await topOf(page).getByRole('button', { name: 'Close', exact: true }).click();
    await topOf(page).waitFor({ state: 'detached' });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('4: filtered-out cards still count in the bar', async () => {
  const { state, ui, page } = await startThree();
  try {
    await dialogOf(page).getByRole('button', { name: 'Run in background', exact: true }).click();
    await page.getByRole('textbox', { name: 'Search use cases' }).fill('Score upsell');
    await poll(async () => (await page.locator('[data-use-case-no]').count()) === 1, 'only one card is shown');
    assert.equal(await topText(page), 'Calculating value: 0 of 3 done · 3 working');
    for (const id of ID3) state.releasePlan(id);
    await poll(() => state.puts.length === 3, 'three saves arrive');
    for (const id of ID3) state.releasePut(id);
    await poll(async () => (await topText(page)).startsWith('Value calculated for 3 of 3'), 'the run ends');
  } finally { await ui.close(); }
});

test('5: at 390 px the bar does not overflow', async () => {
  const { ui, page } = await startThree();
  try {
    await page.setViewportSize({ width: 390, height: 800 });
    await topOf(page).waitFor();
    await dialogOf(page).getByRole('button', { name: 'Run in background', exact: true }).click();
    await topOf(page).waitFor();
    const m = await topOf(page).evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, right: el.getBoundingClientRect().right, doc: document.documentElement.scrollWidth }));
    assert.ok(m.sw <= m.cw, `bar scrolls sideways (${m.sw} > ${m.cw})`);
    assert.ok(m.right <= 390, `bar leaves the screen (${m.right})`);
    assert.ok(m.doc <= 390, `page scrolls sideways (${m.doc})`);
  } finally { await ui.close(); }
});
