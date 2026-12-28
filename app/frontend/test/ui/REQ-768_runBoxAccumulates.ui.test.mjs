import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { PLAN } from './valueWizardSupport.mjs';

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
