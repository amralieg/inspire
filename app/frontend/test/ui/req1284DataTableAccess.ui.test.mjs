import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const mount = (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: true }], truncated: false }));
  app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true }] }));
  app.get('/api/tables/:catalog/:schema', (req, res) => {
    const p = `${req.params.catalog}.${req.params.schema}`;
    res.json({ count: 3, metric_views: [], tables: [
      { name: 'orders', full_name: `${p}.orders`, readable: true, inspire_readable: true },
      { name: 'vault', full_name: `${p}.vault`, readable: false, inspire_readable: false },
      { name: 'denied', full_name: `${p}.denied`, readable: true, pickable: false, request: 'person', inspire_readable: null },
    ] });
  });
};

test('REQ-1284: the Data step marks a table the person cannot read as not Accessible and names who to ask, and only the readable table is Accessible', async () => {
  const ui = await openUi('wizStep', {}, '&step=data', { mount, init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { dataChoice: 'choose' }; }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /Expand alpha$/i }).click();
    await step.getByRole('button', { name: /Expand alpha.sales/i }).click();
    await step.locator('tr[data-grid-row="alpha.sales.orders"]').waitFor({ timeout: 15000 });
    const more = step.getByRole('button', { name: /^Show \d+ (tables?|objects?|rows?) you cannot read$/ });
    if (await more.count()) await more.click();
    const text = async (name) => (await step.locator(`tr[data-grid-row="alpha.sales.${name}"]`).innerText());
    assert.match(await text('orders'), /Accessible/);
    for (const name of ['vault', 'denied']) {
      const row = await text(name);
      assert.doesNotMatch(row, /Accessible/, `${name} is not Accessible`);
      assert.match(row, /No access[\s\S]*Ask your data owner for SELECT/, `${name} says No access and who to ask`);
      assert.equal(await step.locator(`tr[data-grid-row="alpha.sales.${name}"]`).getByRole('checkbox').count(), 0, `${name} cannot be ticked`);
    }
  } finally { await ui.close(); }
});
