// REQ-378 (Amr): a column search shows no connection error when Databricks answers; a real failure shows one line with the reason and Try again, not one per row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const REASON = 'Inspire lost its connection to Databricks, so try again in a minute.';
const SCHEMAS = ['a', 'b', 'c'];
const world = (failing) => (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'main', inspire_readable: true }], truncated: false }));
  app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: SCHEMAS.map((n) => ({ name: n, full_name: `${req.params.catalog}.${n}`, inspire_readable: true })) }));
  app.get('/api/tables/:catalog/:schema', (req, res) => {
    if (failing.on) return res.status(503).json({ error: REASON });
    res.json({ tables: [{ name: 't', full_name: `${req.params.catalog}.${req.params.schema}.t`, readable: true }], count: 1, metric_views: [] });
  });
};

async function openColumnSearch(failing) {
  const ui = await openUi('launch', {}, '', { mount: world(failing) });
  const { page } = ui;
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  for (const s of SCHEMAS) await page.locator(`button[title="${s}"]`).click();
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Focus on part of your data/ }).click();
  await page.getByRole('radio', { name: /Set filters by hand/ }).click();
  await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
  return ui;
}

// must-fail: three schemas whose listing fails for one reason show that reason once, with one Try again, and Try again clears it once Databricks answers.
test('REQ-378: three failing listings show the reason once with one Try again, and Try again clears it', async () => {
  const failing = { on: true };
  const ui = await openColumnSearch(failing);
  const { page } = ui;
  try {
    await page.locator('[data-list-errors]').waitFor({ timeout: 15000 });
    assert.equal(await page.locator('[data-list-errors] [role="alert"]').count(), 1, 'one line, not one per schema');
    assert.match(await page.locator('[data-list-errors]').innerText(), /lost its connection to Databricks/);
    assert.doesNotMatch(await page.locator('[data-list-errors]').innerText(), /and \d+ more/, 'the same reason is not counted again');
    assert.equal(await page.locator('[data-list-errors]').getByRole('button', { name: 'Try again' }).count(), 1, 'one Try again');
    failing.on = false;
    await page.locator('[data-list-errors]').getByRole('button', { name: 'Try again' }).click();
    await page.locator('[data-list-errors]').waitFor({ state: 'detached', timeout: 15000 });
  } finally {
    await ui.close();
  }
});

// must-keep: Databricks answers every listing, so no connection error shows at all.
test('REQ-378: when every listing is answered no connection error shows', async () => {
  const ui = await openColumnSearch({ on: false });
  const { page } = ui;
  try {
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('[data-list-errors]').count(), 0);
    assert.equal(await page.getByText(/lost its connection/).count(), 0);
  } finally {
    await ui.close();
  }
});
