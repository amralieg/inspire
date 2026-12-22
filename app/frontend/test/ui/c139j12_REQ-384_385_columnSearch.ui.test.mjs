import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'segment_rollup'] },
  columnsByTable: {
    'main.s.orders': [COL('order_id', 'BIGINT', 1), COL('brand', 'STRING', 2)],
    'main.s.segment_rollup': [COL('segment', 'STRING', 1), COL('segment_id', 'BIGINT', 2)],
  },
  readinessRows: [{ row_count: '1200' }],
};

const shape = (page) => page.evaluate(() => {
  const hits = [...document.querySelectorAll('[data-column-hits] > li')];
  return {
    headers: document.querySelectorAll('[data-column-hits] > li:not([data-column-hit])').length,
    notColumnFirst: hits.filter((li) => li.hasAttribute('data-column-hit') && !li.querySelector('[data-dotted-name]')?.textContent.endsWith(li.getAttribute('data-column-hit'))).length,
    names: hits.map((li) => li.querySelector('[data-dotted-name]')?.textContent ?? null),
    collapseBox: document.querySelectorAll('input[type="checkbox"][aria-label="Collapse names"]').length,
  };
});

test('REQ-384 REQ-385 must-fail: a stub list with table header rows, rows led by a table name and no Collapse names box is flagged', async () => {
  const ui = await openUi('launch', STATE);
  const stub = ui.page;
  try {
    await stub.evaluate((html) => { document.body.innerHTML = html; }, `<ul data-column-hits><li><h4>orders</h4></li><li data-column-hit="segment"><span data-dotted-name>main.s.orders.segment_x</span></li><li data-column-hit="brand"><span data-dotted-name>main.s.orders.brand</span></li></ul>`);
    const seen = await shape(stub);
    assert.equal(seen.headers, 1);
    assert.equal(seen.notColumnFirst, 1);
    assert.equal(seen.collapseBox, 0);
  } finally {
    await ui.close();
  }
});

test('REQ-384 REQ-385 must-keep: the real search for "segment" lists only matching columns as <..>.table.column with the Collapse names box', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    for (const t of ['main', 's', 'orders', 'segment_rollup']) await page.locator(`button[title="${t}"]`).click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
    await until(async () => (await page.locator('[data-search-hint]').count()) === 1, 'columns read', 15000);
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('segment');
    await page.locator('[data-column-hit="segment"]').first().waitFor({ timeout: 10000 });
    assert.deepEqual(await shape(page), { headers: 0, notColumnFirst: 0, names: ['<..>.segment_rollup.segment', '<..>.segment_rollup.segment_id'], collapseBox: 1 });
  } finally {
    await ui.close();
  }
});
