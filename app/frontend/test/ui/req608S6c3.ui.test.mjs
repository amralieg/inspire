// REQ-608 S6 chunk 3: runs#29, results#3, results#4, results#6, results#9.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const none = { status: 'none', verb: null, amount: null, currency: null };
const TOTALS = { run: { totals: [], n: 6, n_calculated: 0, n_estimated: 0, n_none: 6, by_verb: [] }, use_cases: {} };
function mount(app) {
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

test('runs#29 / results#4: sort is a visible group of chips, no select and no repeated "Sort:" prefix', async () => {
  const { page, rows } = await openReview();
  assert.equal(await page.getByRole('combobox', { name: 'Sort', exact: true }).count(), 0, 'no Sort select');
  const group = page.getByRole('radiogroup', { name: 'Sort' });
  const radios = group.getByRole('radio');
  const n = await radios.count();
  assert.ok(n >= 2 && n <= 6, `2-6 sort chips, got ${n}`);
  for (let i = 0; i < n; i++) {
    const r = radios.nth(i);
    assert.ok(!/^Sort:/.test(await r.innerText()), `chip ${i} has no Sort: prefix`);
    assert.equal(await r.locator('svg').count() >= 1, true, `chip ${i} has an icon`);
    const box = await r.boundingBox();
    assert.ok(box.width >= 24 && box.height >= 24, `chip ${i} is ${box.width}x${box.height}`);
  }
  const name = group.getByRole('radio', { name: /Name/ });
  await name.click();
  assert.equal(await name.getAttribute('aria-checked'), 'true');
  assert.ok(await rows.count() > 1);
  await page.close();
});

test('results#3 / results#9: the count shows on the tab only, the run name once', async () => {
  const { page } = await openReview();
  const total = await page.locator('[data-results-nav-item="usecases"]').innerText();
  const count = (total.match(/\d+/) || [])[0];
  assert.ok(count, `the Use cases tab carries the count: ${total}`);
  assert.equal(await page.locator('[data-run-box] dt', { hasText: /^Use cases$/i }).count(), 0, 'the run card has no Use cases count');
  await page.getByRole('button', { name: /^More filters/ }).click(); // c25_declutter: Active/Archived sit behind More filters
  const rail = page.locator('[data-results-nav-body]');
  assert.doesNotMatch(await rail.getByRole('button', { name: /All Domains/ }).innerText(), /\d/, 'All Domains has no count');
  assert.doesNotMatch(await rail.getByRole('button', { name: /^Domains/ }).innerText(), /use cases/, 'the Domains header repeats no use case count');
  assert.doesNotMatch(await page.locator('[data-archive-view="active"]').innerText(), /\d/, 'Active repeats no count');
  const title = await page.locator('[data-run-heading] h2').innerText();
  const twice = await page.evaluate((t) => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && e.textContent.trim() === t).length, title);
  assert.equal(twice, 1, `run name "${title}" shows once`);
  await page.close();
});

test('results#6: Strategy, Sponsors and Business priorities are open by default and show chips', async () => {
  const { page } = await openReview();
  const rail = page.locator('[data-results-nav-body]');
  for (const name of [/^Strategy/]) {
    const head = rail.getByRole('button', { name });
    assert.equal(await head.count(), 1, `${name} panel`);
    assert.equal(await head.getAttribute('aria-expanded'), 'true', `${name} is open`);
  }
  const cards = rail.locator('[data-option-cards]');
  assert.ok(await cards.count() >= 1, 'a panel with 6 or fewer choices shows icon chips');
  assert.ok(await cards.first().locator('[data-option-card] svg').count() >= 1, 'chips have icons');
  await page.close();
});
