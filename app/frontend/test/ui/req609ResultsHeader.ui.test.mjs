import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openReview } from './req512Support.mjs';

test.after(closeBrowser);

const hoursInput = (page, label) => page.getByRole('spinbutton', { name: `Hours for each ${label}` });

test('REQ-609: the Results page Review header is two rows, and its "See and edit the hours" table edits, resets and saves the figures every run and Settings use', async () => {
  const { ui, page } = await openReview();
  try {
    const box = page.locator('[data-run-box]');
    await box.waitFor({ timeout: 15000 });
    assert.ok(await box.locator('[data-run-stat]').count() >= 3, 'row one: the run counts');
    const cards = box.locator('[data-run-header-value] > *');
    const total = await cards.count();
    assert.ok(total >= 2, `row two: the cards (${total})`);
    const a = await cards.nth(0).boundingBox();
    const b = await cards.nth(1).boundingBox();
    assert.ok(Math.abs(a.width - b.width) < 2, `two equal cards (${a.width} vs ${b.width})`);
    const heading = await box.locator('[data-run-heading]').boundingBox();
    assert.ok(a.y > heading.y + heading.height - 1, 'the cards sit below the heading row');
    await page.locator('[data-consultant-saved] [data-consultant-open]').click();
    const hours = box.locator('[data-consultant-hours]');
    await hours.waitFor();
    assert.deepEqual((await hours.locator('tbody tr td:first-child').allInnerTexts()).slice(0, 3), ['Use cases written', 'MVPs built', 'Documents written']);
    assert.equal(await hoursInput(page, 'use cases written').inputValue(), '6');
    assert.equal(await hoursInput(page, 'mvps built').inputValue(), '80');
    assert.equal(await hoursInput(page, 'documents written').inputValue(), '16');
    const totalText = () => hours.locator('tbody tr').last().innerText();
    const before = await totalText();
    await hoursInput(page, 'use cases written').fill('10');
    assert.notEqual(await totalText(), before, 'the total follows the edited hours');
    await page.getByRole('button', { name: 'Reset to typical' }).click();
    assert.equal(await hoursInput(page, 'use cases written').inputValue(), '6');
    assert.equal(await totalText(), before);
    await hoursInput(page, 'use cases written').fill('10');
    await page.getByRole('button', { name: 'Save for all runs' }).click();
    assert.equal(await page.evaluate(() => localStorage.getItem('inspire_consultant_hours_uc')), '10');
    assert.match(await page.getByRole('status').filter({ hasText: 'Saved' }).innerText(), /Every run and Settings use these values/);
    assert.equal(await page.locator('[data-value-by-kind]').count(), 0, 'Value by kind is closed until Why?');
    await page.getByRole('button', { name: 'Why?' }).click();
    const kinds = (await page.locator('[data-value-by-kind] tbody tr').allInnerTexts()).map((r) => r.replace(/\s+/g, ' ').trim());
    assert.deepEqual(kinds.map((r) => r.split(' (')[0]), ['Reviewed calculation', 'Provisional estimate', 'Total']);
    assert.match(kinds[2], /^Total \(USD\) \$6\.7M$/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-609: Settings renders the same hours table (no counts), and saving there writes the figures the Review header reads', async () => {
  const { openUi } = await import('./uiSupport.mjs');
  const ui = await openUi('config', { envSkipsSetupWizard: true, isDatabricksApp: true });
  try {
    const { page } = ui;
    const hours = page.locator('[data-consultant-hours]');
    await hours.waitFor({ timeout: 15000 });
    assert.deepEqual(await hours.locator('thead th').allInnerTexts(), ['Work go/inspire did', 'Hours each']);
    assert.deepEqual(await hours.locator('tbody tr td:first-child').allInnerTexts(), ['Use cases written', 'MVPs built', 'Documents written']);
    assert.equal(await hoursInput(page, 'use cases written').inputValue(), '6');
    await hoursInput(page, 'mvps built').fill('90');
    await page.getByRole('button', { name: 'Save for all runs' }).click();
    assert.equal(await page.evaluate(() => localStorage.getItem('inspire_consultant_hours_mvp')), '90');
    assert.ok(await page.getByRole('button', { name: 'Reset to typical' }).isVisible());
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-609: rendered through the Results page, the all-runs list box counts the run use cases (10 x 6 = 60 h), not the use cases that carry a value (3 x 6 = 18 h)', async () => {
  const { openUi, totalsQueryMissing } = await import('./uiSupport.mjs');
  const { REVIEW_RESULTS, REVIEW_STATE } = await import('./reviewFixtures.js');
  const { DEFAULTS, TOTALS, mountReview } = await import('./req512Support.mjs');
  const RUN = { totals: [{ currency: 'USD', amount: 3.1e6, calculated: 3.1e6, estimated: 0 }], n: 3, n_calculated: 3, n_estimated: 0, n_mvps: 0 };
  const ago = (ms) => new Date(Date.now() - ms).toISOString();
  const sessions = ['81'].map((sid) => ({ session_id: sid, business_name: `Run ${sid}`, completed_percent: 100, processing_status: 'done', create_at: ago(60000), completed_on: ago(60000),
    business_runs: 1, business_rank: 1, usecase_overview: { total: 10, high: 1, meets: 1, below: 1, domains: 1, unread: {}, avg_inspire_score: 6, preview_use_cases: [], use_case_titles: ['A', 'B'] } }));
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS, sessions }, '', { mount: (app) => {
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id ? TOTALS : { runs: [{ session_id: '81', run_value: RUN }], all: RUN, truncated: false, cap: 20 }));
    app.get('/api/inspire/portfolio', (_req, res) => res.json({ totals: { runs: 1, use_cases: 10 }, sessions: { 81: { use_cases: 10, docs: 0, mvps_live: 0 } }, truncated: false, missing: [] }));
    mountReview(app);
  } });
  try {
    const { page } = ui;
    await page.getByRole('button', { name: /Refresh: change run/ }).click();
    const row = page.locator('[data-consultant-saved]').first();
    await row.waitFor({ timeout: 15000 });
    await page.waitForFunction(() => /\d+ hours at/.test(document.querySelector('[data-consultant-saved]')?.innerText || ''), null, { timeout: 10000 });
    const text = await row.innerText();
    assert.match(text, /60 hours at/, text);
    assert.doesNotMatch(text, /18 hours/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
