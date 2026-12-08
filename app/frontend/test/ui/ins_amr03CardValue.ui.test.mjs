import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.after(closeBrowser);

// INS-AMR-03 (D-AMR-09): after a build the Build card shows one value, the built one; 0 or missing reads "value not calculated yet".
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };

async function cardLine(history, totalsOfUc) {
  const mount = (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {} }));
    app.get('/api/inspire/value/totals', (_req, res) => res.json({ run: { totals: [], n: 1, n_calculated: 0, n_estimated: 1, n_none: 0, by_verb: [] }, use_cases: { 'N01-U01': totalsOfUc } }));
  };
  const ui = await openUi('app', { ...REVIEW_STATE, history }, '', { mount });
  const { page } = ui;
  try {
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
    await page.evaluate(() => { window.location.hash = '#/build/42/N01-U01'; });
    await page.locator('[aria-label="Use case"]').waitFor({ timeout: 20000 });
    const line = page.locator('[aria-label="Use case"] [data-value-estimate]').first();
    await line.waitFor({ timeout: 20000 });
    await page.waitForTimeout(500);
    return await line.innerText();
  } finally {
    await ui.close();
  }
}

const PROVISIONAL = { status: 'estimated', amount: 90000, currency: 'USD', verb: 'Value at stake' };

test('INS-AMR-03: Build card shows one value', async () => {
  const positive = await cardLine([built()], { status: 'measured', amount: 120000, currency: 'USD', verb: 'Value at stake', mvp: true });
  assert.match(positive, /120K/, `built value shown (line: ${positive})`);
  assert.doesNotMatch(positive, /90K|[Pp]rovisional/, `no provisional figure beside it (line: ${positive})`);
  for (const [name, totals] of [['built 0', { ...PROVISIONAL, status: 'measured', amount: 0, mvp: true }], ['built, no measured value', { ...PROVISIONAL, mvp: true }]]) {
    const line = await cardLine([built()], totals);
    assert.match(line, /value not calculated yet/, `${name}: says so (line: ${line})`);
    assert.doesNotMatch(line, /\$\s*0\b|90K|[Pp]rovisional/, `${name}: no $0, no provisional figure (line: ${line})`);
  }
  const unbuilt = await cardLine([], PROVISIONAL);
  assert.match(unbuilt, /90K/, `not built keeps the provisional value (line: ${unbuilt})`);
  assert.match(unbuilt, /[Pp]rovisional/, `not built keeps the provisional label (line: ${unbuilt})`);
});
