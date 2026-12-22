import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const LONG = 'customer_transaction_history_for_retail_segments_and_regions_2026_quarterly';
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': [LONG, 'customers'] },
  columnsByTable: {
    [`main.s.${LONG}`]: [{ column_name: 'customer_id', data_type: 'BIGINT', ordinal_position: 1 }],
    'main.s.customers': [{ column_name: 'customer_id', data_type: 'BIGINT', ordinal_position: 1 }],
  },
  primaryKeys: [],
};

const box = (page, selector) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  const r = el.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
}, selector);

test('REQ-382: Source list, Link button and Target list sit in one row inside the section, and a long name is cut with an ellipsis and keeps its full name on hover', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator(`button[title="${LONG}"]`).first().click();
    await page.locator('button[title="customers"]').first().click();
    await idle(page);
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.locator('[data-relationships]').waitFor({ timeout: 15000 });
    for (const [width, height] of [[1440, 900], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      const section = await box(page, '[data-relationships]');
      const src = await box(page, '[data-list="source"]');
      const tgt = await box(page, '[data-list="target"]');
      const link = await box(page, '[data-link-open]');
      assert.ok(src.right <= link.left + 1 && link.right <= tgt.left + 1, `${width}x${height}: Source, Link and Target are in one row, in that order`);
      assert.ok(Math.abs(src.top - tgt.top) <= 1, `${width}x${height}: Source and Target start at the same height`);
      assert.ok(src.left >= section.left - 1 && tgt.right <= section.right + 1, `${width}x${height}: the lists stay inside the section (no clipping)`);
      const button = page.locator('[data-list="source"]').getByRole('button', { name: LONG, exact: true });
      const cut = await button.evaluate((el) => ({ over: el.scrollWidth - el.clientWidth, overflow: getComputedStyle(el).textOverflow, hover: el.getAttribute('title') }));
      assert.ok(cut.over > 0 && cut.overflow === 'ellipsis', `${width}x${height}: the long name is cut with an ellipsis (hidden ${cut.over}px, ${cut.overflow})`);
      assert.equal(cut.hover, `main.s.${LONG}`, 'the full name is on hover');
    }
  } finally {
    await ui.close();
  }
});
