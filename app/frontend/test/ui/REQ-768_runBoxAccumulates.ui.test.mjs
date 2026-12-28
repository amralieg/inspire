import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { PLAN, mountWizard, openCard } from './valueWizardSupport.mjs';
import { createRequire } from 'node:module';

test.after(closeBrowser);

test('REQ-768: the value so far box sits left of the progress bar and its total grows as each use case is calculated', async () => {
  const base = SCORED.domains[0].use_cases[0];
  const many = { ...SCORED, domains: [{ ...SCORED.domains[0], use_cases: Array.from({ length: 6 }, (_, i) => ({ ...base, No: `M01-U${i + 1}`, Name: `Case ${i + 1}` })) }] };
  const useCases = many.domains[0].use_cases.map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const gates = {};
  const open = {};
  for (const u of useCases) gates[u.id] = new Promise((r) => { open[u.id] = r; });
  const amounts = [150000, 250000, 300000];
  let puts = 0;
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: many }, '', { mount: (app) => {
    mountReview(app);
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.post('/api/inspire/value/case-plan', async (req, res) => { await gates[req.body.use_case_id]; res.json({ plan: { ...PLAN, use_case_id: req.body.use_case_id, basis: 'use_case' } }); });
    app.post('/api/inspire/value/preview', (_req, res) => res.json({ yearly: { total: { unit: 'USD', amount: 100 } } }));
    app.put('/api/inspire/value/answers', (_req, res) => { const amount = amounts[puts]; puts += 1; res.json({ version: 1, yearly: { total: { unit: 'USD', amount }, calculated: true } }); });
  } });
  try {
    const { page } = ui;
    const progress = page.locator('[data-value-run-progress]');
    await progress.waitFor({ timeout: 10000 });
    const box = await progress.locator('[data-value-run-total]').boundingBox();
    const bar = await progress.getByRole('progressbar', { name: 'Value progress' }).boundingBox();
    assert.ok(box.x + box.width <= bar.x + 1, `the box (x ${box.x}+${box.width}) is on the left of the bar (x ${bar.x})`);
    const total = progress.locator('[data-total-amount]');
    const label = progress.locator('[data-value-run-label]');
    const wait = async (re) => { for (let i = 0; i < 100 && !re.test(await label.innerText()); i += 1) await page.waitForTimeout(100); };
    assert.equal((await total.innerText()).trim(), '0');
    open[useCases[0].id]();
    await wait(/^1 of 6/);
    assert.equal((await total.innerText()).trim(), '$150K');
    open[useCases[1].id]();
    await wait(/^2 of 6/);
    assert.equal((await total.innerText()).trim(), '$400K');
    open[useCases[2].id]();
    await wait(/^3 of 6/);
    assert.equal((await total.innerText()).trim(), '$700K');
  } finally { Object.values(open).forEach((f) => f()); await ui.close(); }
});

const VCP = createRequire(import.meta.url)('../../../backend/lib/valueCasePlan.js');
const ROWS = 4321;
const COLUMNS = [{ column_name: 'kind', data_type: 'STRING' }, { column_name: 'amount', data_type: 'DOUBLE' }];
const planWhy = (why) => VCP.planFrom({ choices: [{ message: { content: JSON.stringify({ case_noun: 'order', drivers: [{ id: 'time_saved', on: true, why: 'x', asks: ['events_per_year', 'people', 'hours_saved', 'cost_per_hour'].map((id) => ({ id, source: 'estimate', default: 10, why })) }] }) } }] }, COLUMNS, '', ROWS);

test('REQ-768: every value input is tied to the records read, an input that is not is marked assumed, and the model is told the row count', () => {
  for (const a of planWhy('typical for most teams').drivers[0].asks) assert.equal(a.assumed, true, a.id);
  for (const a of planWhy('about the 4,321 rows read').drivers[0].asks) assert.ok(!a.assumed, a.id);
  assert.match(VCP.planMessages({ table: 't', columns: COLUMNS, rows: ROWS })[1].content, /Rows: 4,321/);
  const fallback = { ...VCP.defaultPlanOf({ use_case: 'cost of manual work' }, COLUMNS), facts: { rows: ROWS } };
  const inputs = VCP.yearlyOf({ ...fallback, groups: [{ g: 'All', records_per_year: ROWS, metrics: {} }] }, { currency: 'USD', calculated: true }).yearly.parts[0].inputs;
  assert.equal(inputs.find((i) => i.id === 'events_per_year').value, ROWS);
});

const MANUAL = { verb: 'INCREASE REVENUE', period: 'Per Year', calculated: true, currency: 'USD', total: { unit: 'USD', amount: 250000 }, manual: { by: 'Finance team', reason: 'Q3 board figure' } };
const editor = (puts) => openCard(mountWizard({ puts, putReply: { status: 200, body: { version: 3, yearly: MANUAL, disclaimer: 'x' } } }));

test('REQ-768: the Edit value button looks like the use case name Edit button, and Edit offers Keep this number, Let me add manually and Recalculate', async () => {
  const puts = [];
  const { ui, card, page } = await editor(puts);
  try {
    const value = card.getByRole('button', { name: 'Edit value' });
    const name = card.getByRole('button', { name: /^Rename / });
    await value.waitFor(); await name.waitFor();
    const read = (b) => b.evaluate((el) => ({ cls: [...el.classList].sort().join(' '), h: Math.round(el.getBoundingClientRect().height) }));
    assert.deepEqual(await read(value), await read(name));
    await value.click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.waitFor();
    assert.match(await panel.innerText(), /How we got this number/);
    for (const n of ['Keep this number', 'Let me add manually', 'Recalculate']) assert.equal(await panel.getByRole('button', { name: n }).count(), 1, n);
    await panel.getByRole('button', { name: 'Keep this number' }).click();
    await panel.waitFor({ state: 'hidden' });
    assert.equal(puts.length, 0, 'Keep saves nothing');
    await value.click();
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    await panel.getByLabel('Number').fill('250000');
    await panel.getByLabel('By whom').fill('Finance team');
    await panel.getByLabel('Reason').fill('Q3 board figure');
    await panel.getByRole('button', { name: 'Save' }).click();
    await panel.waitFor({ state: 'hidden' });
    assert.equal(puts.length, 1);
    assert.deepEqual([puts[0].answers.manual.amount, puts[0].answers.manual.by, puts[0].answers.manual.reason], [250000, 'Finance team', 'Q3 board figure']);
    await value.click();
    await panel.getByRole('button', { name: 'Recalculate' }).click();
    await page.getByRole('dialog', { name: /^Calculating Value at Stake for / }).waitFor();
  } finally { await ui.close(); }
});
