// REQ-441: a use case whose value run failed (a server error, worth asking again) offers Retry on its row; Retry runs that use case again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { PLAN } from './valueWizardSupport.mjs';
import { SCORED } from './req512Support.mjs';

test.after(closeBrowser);

const FAIL = 'N02-U01'; // a row with no value yet (it keeps its Calculate button)

test('REQ-441: a failed value row shows Retry; Retry asks for that use case again and the row gets its value', async () => {
  const useCases = SCORED.domains.flatMap((d) => d.use_cases).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const asked = [];
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: SCORED }, '', { mount: (app) => {
    mountReview(app);
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.post('/api/inspire/value/case-plan', (req, res) => {
      const id = req.body.use_case_id;
      asked.push(id);
      if (id === FAIL && asked.filter((x) => x === id).length === 1) { res.status(500).json({ error: 'busy' }); return; }
      res.json({ plan: { ...PLAN, use_case_id: id, basis: 'use_case' } });
    });
    app.post('/api/inspire/value/preview', (_req, res) => res.json({ yearly: { total: { unit: 'USD', amount: 1.2e6 } } }));
    app.put('/api/inspire/value/answers', (_req, res) => res.json({ version: 1, yearly: { total: { unit: 'USD', amount: 1.2e6 }, calculated: true } }));
  } });
  try {
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    const row = list.locator(`[data-use-case-row][data-use-case-no="${FAIL}"]`);
    await row.waitFor({ timeout: 15000 });
    const retry = row.locator('[data-value-retry]');
    await retry.waitFor({ timeout: 15000 });
    await retry.click();
    for (let i = 0; i < 100 && asked.filter((x) => x === FAIL).length < 2; i += 1) await ui.page.waitForTimeout(100);
    assert.equal(asked.filter((x) => x === FAIL).length, 2, 'Retry asked for that use case again');
    for (let i = 0; i < 100 && (await row.locator('[data-value-retry]').count()); i += 1) await ui.page.waitForTimeout(100);
    assert.equal(await row.locator('[data-value-retry]').count(), 0, 'the row no longer offers Retry once it has its value');
    assert.deepEqual(ui.pageErrors.filter((e) => !/status of 500/.test(e)), []); // the 500 is the planted failure
  } finally { await ui.close(); }
});
