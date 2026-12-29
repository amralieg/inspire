import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const STATE = { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders', 'customers'] }, columnsByTable: {} };

test('REQ-646: the real Launch page draws the catalog field and the picked catalog and table with the one Unity Catalog icon set', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await idle(page);
    const drawn = await page.evaluate(() => [...document.querySelectorAll('[data-uc-icon]')].map((e) => `${e.getAttribute('data-uc-icon')}:${(e.closest('button,label,span,div')?.textContent || '').trim().slice(0, 40)}`));
    assert.ok(drawn.includes('catalog:main'), `the picked catalog is drawn with the catalog icon (${drawn})`);
    assert.ok(drawn.includes('table:orders'), `the picked table is drawn with the table icon (${drawn})`);
    assert.ok(drawn.some((d) => d.startsWith('catalog:')), 'the Unity Catalog field is drawn with the catalog icon');
    assert.equal(await page.locator('svg.lucide-table-2, svg.lucide-table-properties').count(), 0, 'no other table glyph is drawn on the page');
    assert.equal(await page.locator('[data-uc-icon="table"]').first().evaluate((e) => e.getAttribute('class')?.includes('lucide-table')), true, 'the table icon is the Unity Catalog grid glyph');
  } finally { await ui.close(); }
});
