// REQ-608 S7 chunk 4: runs#32 (Cancel is destructive), value#14 (tiles say how many are still being checked), docs#6 (step heading is the question).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

const RUNS = [
  { plan_id: 'r-ok', session_id: '1', domain: 'Gamma', status: 'deferred' },
];
const mountRuns = (app) => app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: RUNS, cache: {} }));

test('runs#32: Cancel is styled as the destructive action, not like Open', async () => {
  const ui = await openUi('runs', {}, '', { mount: mountRuns });
  try {
    const row = ui.page.locator('[data-run-row="r-ok"]');
    await row.waitFor({ timeout: 15000 });
    const look = (name) => row.getByRole('button', { name, exact: true }).evaluate((b) => { const s = getComputedStyle(b); return { color: s.color, border: s.borderTopColor }; });
    const open = await look('Open');
    const cancel = await look('Cancel');
    assert.notEqual(cancel.color, open.color, JSON.stringify({ open, cancel }));
    assert.notEqual(cancel.border, open.border, JSON.stringify({ open, cancel }));
  } finally { await ui.close(); }
});

test('value#14: while the live status is not read yet, the tiles say how many are being checked', async () => {
  const mount = (app) => app.get('/api/inspire/implement/live', () => {}); // never answers: the tiles stay in "Checking"
  const ui = await openUi('implement', STUDIO_STATE, '', { mount });
  try {
    const tiles = ui.page.locator('[data-asset-tiles]');
    await tiles.waitFor({ timeout: 15000 });
    await ui.page.waitForFunction(() => /^Checking \d+ of 6$/.test(document.querySelector('[data-asset-tiles] [data-tile-state]')?.textContent || ''), null, { timeout: 15000 })
      .catch(() => {});
    const states = await tiles.locator('[data-tile-state]').allInnerTexts();
    const checking = states.filter((s) => s.startsWith('Checking'));
    assert.ok(checking.length > 0, JSON.stringify(states));
    for (const s of checking) assert.equal(s, `Checking ${checking.length} of 6`, JSON.stringify(states));
  } finally { await ui.close(); }
});

test('docs#6: the first step heading is the question alone, and the question is not repeated under it', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] }, use_cases: {} }));
  } });
  const { page } = ui;
  try {
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    await page.getByRole('checkbox', { name: 'Select Predict churn', exact: true }).check();
    await page.getByRole('checkbox', { name: 'Select Score upsell', exact: true }).check();
    await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
    const dialog = page.getByRole('dialog', { name: /Generate documents/ });
    await dialog.waitFor();
    const section = dialog.locator('[data-docs-page="documents"]');
    assert.equal((await section.locator('h3').innerText()).trim(), 'Which documents do you want?');
    assert.equal(await section.getByText('Which documents do you want?').count(), 1, 'the question shows once');
  } finally { await ui.close(); }
});
