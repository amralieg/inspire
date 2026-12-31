import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED, TOTALS } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const REASON = 'go/inspire found no records to plan a value on this table, so there is nothing to estimate from defaults.';

test('FX-37 D19/D20: a skipped row in the value run dialog keeps its name on one line at full width, the reason under it', async () => {
  const useCases = SCORED.domains.flatMap((d) => d.use_cases).slice(0, 3).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: { ...SCORED, domains: [{ ...SCORED.domains[0], use_cases: SCORED.domains[0].use_cases.slice(0, 3) }] } }, '', { mount: (app) => {
    app.get('/api/inspire/value/totals', (_req, res) => res.json({ ...TOTALS, use_cases: Object.fromEntries(Object.keys(TOTALS.use_cases).map((k) => [k, { status: 'none', verb: null, amount: null, currency: null }])) }));
    mountReview(app);
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.post('/api/inspire/value/case-plan', (_req, res) => res.status(422).json({ error: REASON }));
  } });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    const bar = page.locator('[data-value-run-progress] [data-value-bg]');
    await bar.waitFor({ timeout: 15000 });
    await bar.getByRole('button', { name: 'Open' }).click();
    const dialog = page.getByRole('dialog', { name: 'Value run' });
    await dialog.waitFor({ timeout: 5000 });
    const row = dialog.locator('[data-value-run-row][data-value-run-state="skipped"]').first();
    await row.waitFor({ timeout: 15000 });
    const name = row.locator('[data-value-run-name]');
    const reason = row.locator('[data-value-run-reason]');
    assert.equal(await name.count(), 1, 'the skipped row has its own name element');
    assert.equal(await reason.count(), 1, 'the skipped row shows its reason');
    const n = await name.boundingBox();
    const r = await reason.boundingBox();
    assert.ok(n.width >= 192, `the name keeps its width (${n.width}px)`);
    assert.ok(n.height < 28, `the name stays on one line (${n.height}px)`);
    assert.ok(r.y >= n.y + n.height - 1, 'the reason sits under the name');
  } finally { await ui.close(); }
});
