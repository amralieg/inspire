// REQ-AUD-01 (D-C49-04): the results list opens on a value shortlist of at most 20; "Show all N" shows every use case and one click returns.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const base = SCORED.domains[0].use_cases[0];
const many = { ...SCORED, domains: [{ ...SCORED.domains[0], use_cases: Array.from({ length: 30 }, (_, i) => ({ ...base, No: `M01-U${i + 1}`, Name: `Case ${i + 1}`, inspire_score: String(1 + (i % 9)) })) }] };
const useCases = many.domains[0].use_cases.map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
const SAVED = { version: 1, saved_at: '2026-11-20T10:00:00Z', answers: { shape: 2, calculated: true }, yearly: { verb: 'INCREASE REVENUE', period: 'Per Year', calculated: true, total: { unit: 'USD', amount: 500000 }, entries: [{ kind: 'money', unit: 'USD', amount: 500000 }] } };

test('the default list shows at most 20, Show all 30 shows 30, one click returns to the shortlist', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: many }, '', { mount: (app) => {
    mountReview(app);
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: { 'M01-U30': SAVED } }));
  } });
  try {
    const rows = ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
    await rows.first().waitFor({ timeout: 15000 });
    assert.equal(await rows.count(), 20);
    await ui.page.getByRole('button', { name: 'Show all 30' }).click();
    assert.equal(await rows.count(), 30);
    await ui.page.getByRole('button', { name: 'Show the top 20' }).click();
    assert.equal(await rows.count(), 20);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
