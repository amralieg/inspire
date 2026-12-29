import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-361 (name): the step is named Data Management and holds two sections in order: Relationships, then Data filter. Fits 1280x800 with no sideways scroll.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const ORDERS = 'main.s.orders';
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers'] },
  columnsByTable: {
    [ORDERS]: [{ column_name: 'order_id', data_type: 'BIGINT', ordinal_position: 1 }, { column_name: 'brand', data_type: 'STRING', ordinal_position: 2 }],
  },
};

test('the step is named Data Management: a visible title above Relationships, and the panel is a region of that name (REQ-361)', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click(); await page.getByRole('radio', { name: /Set filters by hand/ }).click(); // REQ-612 G2: by hand shows the column search
    await page.locator('[data-data-management]').waitFor({ timeout: 15000 });
    const title = page.locator('[data-data-management] h2');
    assert.deepEqual(await title.allInnerTexts(), ['Data Management']);
    assert.ok(await title.boundingBox().then((b) => b.y) < (await page.locator('[data-section="relationships"]').boundingBox()).y, 'the title sits above Relationships');
    await page.getByRole('region', { name: 'Data Management', exact: true }).waitFor();
    assert.equal(await page.getByRole('region', { name: 'Data Management', exact: true }).locator('h3').count(), 2);
  } finally {
    await ui.close();
  }
});
