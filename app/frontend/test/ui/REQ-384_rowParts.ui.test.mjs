import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-384: every matching column is one flat row: the column name (matched text highlighted), then its table and type in small text, then Read, Row filter and (text columns) Load groups. No header rows.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'segment_rollup'] },
  columnsByTable: {
    'main.s.orders': [COL('order_id', 'BIGINT', 1), COL('amount', 'DECIMAL(12,2)', 2)],
    'main.s.segment_rollup': [COL('segment', 'STRING', 1), COL('segment_id', 'BIGINT', 2)],
  },
  readinessRows: [{ row_count: '1200' }],
};

test('REQ-384: each matching row shows the highlighted column, its table and type, Read, Row filter, and Load groups on text columns only', async () => {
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
    await until(async () => (await page.locator('[data-search-hint]').count()) === 1, 'the columns are read', 15000);
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('segment');
    await page.locator('[data-column-hit="segment_id"]').waitFor({ timeout: 10000 });
    const items = page.locator('[data-column-hits] > li');
    assert.equal(await items.count(), 2, 'only the two matching columns, no header rows');
    const text = page.locator('[data-column-hit="segment"]');
    const number = page.locator('[data-column-hit="segment_id"]');
    assert.equal(await text.locator('mark').innerText(), 'segment', 'the match is highlighted');
    assert.match(await text.locator('[data-dotted-name]').innerText(), /segment_rollup\.segment$/, 'the table and the column are on the row');
    assert.equal(await text.locator('span.text-text-tertiary', { hasText: /^STRING$/ }).count(), 1, 'the type is shown in small text');
    assert.equal(await number.locator('span.text-text-tertiary', { hasText: /^BIGINT$/ }).count(), 1);
    assert.equal(await text.getByRole('checkbox', { name: 'Read segment in segment_rollup' }).count(), 1, 'Read');
    assert.equal(await text.getByRole('button', { name: 'Row filter on segment in segment_rollup' }).count(), 1, 'Row filter');
    assert.equal(await text.getByRole('button', { name: 'Load groups on segment in segment_rollup' }).count(), 1, 'Load groups on a text column');
    assert.equal(await number.getByRole('button', { name: 'Row filter on segment_id in segment_rollup' }).count(), 1);
    assert.equal(await number.getByRole('button', { name: /Load groups/ }).count(), 0, 'no Load groups on a number column');
    assert.equal(await page.locator('[data-column-hit="order_id"], [data-column-hit="amount"]').count(), 0, 'a column without the text is not listed');
  } finally {
    await ui.close();
  }
});
