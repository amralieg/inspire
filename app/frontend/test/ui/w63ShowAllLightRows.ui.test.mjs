// REQ-806 (W63): Show all 600 builds its 580 light rows outside React (one chunk element each 60 rows), so the click task stays under 1 s on a slow machine (it ran 1.1-1.6 s).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const N = 600;
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const base = REVIEW_RESULTS.domains[0].use_cases[0];
const many = Array.from({ length: N }, (_, i) => ({ ...base, No: `N${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String(i % 20 + 1).padStart(2, '0')}`, 'Use Case Name': `Scale case ${i + 1}`, Name: `Scale case ${i + 1}` }));
const domains = Array.from({ length: N / 20 }, (_, d) => ({ ...REVIEW_RESULTS.domains[0], name: `Domain ${d + 1}`, use_cases: many.slice(d * 20, d * 20 + 20) }));
const ucv = Object.fromEntries(many.map((u, i) => [u.No, { status: 'calculated', amount: 100000 + i * 1000, currency: 'USD', verb: 'CUT COST' }]));
const TOTALS = { run: { totals: [{ currency: 'USD', amount: 1e8, calculated: 1e8, estimated: 0 }], n: N, n_calculated: N, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0, by_verb: [{ verb: 'CUT COST', currency: 'USD', amount: 1e8, n: N }] }, use_cases: ucv };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
};
test('REQ-806: Show all 600 builds its light rows as a few chunk elements, not 580 React rows, and a light row still opens on a click and on Enter', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: { ...REVIEW_RESULTS, domains } }, '', { mount });
  try {
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    await ui.page.getByRole('button', { name: `Show all ${N}` }).click();
    assert.equal(await list.locator('[data-use-case-row]').count(), N, 'every row is there when the click is answered');
    // Each chunk of light rows is one element whose rows carry no React props: the click task builds about 10 elements, not 580 rows of three.
    const shape = await ui.page.evaluate(() => {
      const light = [...document.querySelectorAll('[data-row-light]')];
      return { light: light.length, chunks: document.querySelectorAll('[data-light-rows]').length, react: light.filter((r) => Object.keys(r).some((k) => k.startsWith('__react'))).length };
    });
    assert.ok(shape.light > 500, `${shape.light} light rows after Show all`);
    assert.ok(shape.chunks > 0 && shape.chunks <= Math.ceil(shape.light / 60), `${shape.light} light rows sit in ${shape.chunks} chunk elements`);
    assert.equal(shape.react, 0, `${shape.react} light rows are React elements`);
    const row = (n) => list.locator(`[data-use-case-no="N${String(Math.floor((n - 1) / 20) + 1).padStart(2, '0')}-U${String((n - 1) % 20 + 1).padStart(2, '0')}"]`);
    assert.equal(await row(300).getAttribute('data-row-light'), '', 'row 300 starts light');
    await row(300).click();
    await list.locator('[data-use-case-row][data-open]').first().waitFor({ timeout: 30000 });
    assert.equal(await row(300).getAttribute('data-open'), '', 'a click opens a light row');
    await ui.page.keyboard.press('Escape'); // the reader closes
    await ui.page.locator('[data-review-reader]').waitFor({ state: 'detached', timeout: 30000 });
    await row(450).focus();
    await ui.page.keyboard.press('Enter');
    await list.locator(`[data-use-case-row][data-open][data-use-case-no="N23-U10"]`).waitFor({ timeout: 30000 });
  } finally { await ui.close(); }
});
