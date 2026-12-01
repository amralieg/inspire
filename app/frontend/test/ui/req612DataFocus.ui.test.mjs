import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-612 G1 (Advanced row "Focus on part of your data", closed, summary on the row) and G2 (three icon cards pick how rows are kept).
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const COLUMNS = ['brand_name', 'location'].map((column_name, i) => ({ column_name, data_type: 'STRING', ordinal_position: i + 1 }));
const STATE = {
  catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] },
  columnsByTable: { 'main.s.orders': COLUMNS }, valuesByColumn: { brand_name: ['Northwind', 'Costa'] },
};
const FOCUS = /Focus on part of your data/;

async function pickOrders(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
}

test('G1 the row is "Focus on part of your data", closed by default, with its summary on the closed row', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await pickOrders(page);
    assert.equal(await page.getByRole('button', { name: /Data Management \(optional\)/ }).count(), 0, 'the old title is gone');
    const row = page.getByRole('button', { name: FOCUS });
    assert.equal(await row.getAttribute('aria-expanded'), 'false', 'closed by default');
    assert.match(await row.innerText(), /All rows/, 'the closed row says what is set');
  } finally { await ui.close(); }
});

test('G2 three icon cards: Use all rows is the default; by hand shows the column search; the row summary follows the pick', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await pickOrders(page);
    const row = page.getByRole('button', { name: FOCUS });
    await row.click();
    const cards = page.locator('[data-option-cards] [role="radio"]');
    assert.deepEqual(await cards.evaluateAll((els) => els.map((e) => e.querySelector('span.text-sm')?.textContent)),
      ['Use all rows', 'Describe what to keep', 'Set filters by hand']);
    assert.equal(await page.locator('[data-option-card="all"]').getAttribute('aria-checked'), 'true', 'default is all rows');
    assert.equal(await page.getByRole('searchbox', { name: 'Search column names' }).count(), 0, 'no column search while all rows');
    await page.locator('[data-option-card="hand"]').click();
    await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
    assert.match(await row.innerText(), /By hand/);
    await page.locator('[data-option-card="describe"]').click();
    assert.equal(await page.getByRole('searchbox', { name: 'Search column names' }).count(), 0, 'describe does not show the column search');
    assert.match(await row.innerText(), /Describe/);
    await page.locator('[data-option-card="all"]').click();
    assert.match(await row.innerText(), /All rows/);
  } finally { await ui.close(); }
});
