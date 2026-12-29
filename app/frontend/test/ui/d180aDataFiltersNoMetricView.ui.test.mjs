import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';
import { START_DRAFT_PREFIX } from '../../src/lib/wizardDraft.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const COL = (name, type, n) => ({ column_name: name, data_type: type, ordinal_position: n });
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers', 'mv_one'] },
  metricViews: ['main.s.mv_one'],
  columnsByTable: {
    'main.s.orders': [COL('order_id', 'BIGINT', 1), COL('brand', 'STRING', 2)],
    'main.s.customers': [COL('customer_id', 'BIGINT', 1), COL('brand', 'STRING', 2)],
  },
  statements: { 'AS ref_table': () => ({ rows: [] }) },
  primaryKeys: [],
  readinessRows: [{ row_count: '1200' }],
};

test('D-180A Data filter never offers or lists a metric view; only the left-out note names it', async () => {
  const ui = await openUi('launch', STATE);
  const { page, pageErrors } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    
    await idle(page);
    for (const name of [/Advanced Settings/, /Focus on part of your data/]) {
      const toggle = page.getByRole('button', { name });
      if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    }
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    await page.locator('[data-data-management]').waitFor({ timeout: 15000 });
    const filter = page.locator('[data-section="data-filter"]');
    await filter.waitFor();
    assert.equal(await filter.getByText('mv_one').count(), 0, 'the Data filter section never names the metric view');
    assert.equal(await filter.getByRole('button', { name: /mv_one/ }).count(), 0, 'no filter control for the metric view');
    assert.equal(await filter.locator('[title*="mv_one"]').count(), 0);
    const line = page.locator('[data-metric-views-left-out]');
    await line.waitFor({ timeout: 15000 });
    await line.getByRole('button', { name: 'Show it' }).click();
    assert.equal(await filter.getByText('mv_one').count(), 0, 'opening the left-out note does not put the view into Data filter');
    assert.deepEqual(await page.locator('[data-metric-views-names] li').allInnerTexts(), ['main.s.mv_one']);
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('D-180A with the real tables picked, Data filter lists exactly those and never the metric view', async () => {
  const ui = await openUi('launch', STATE);
  const { page, pageErrors } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await page.locator('button[title="customers"]').click();
    await idle(page);
    for (const name of [/Advanced Settings/, /Focus on part of your data/]) {
      const toggle = page.getByRole('button', { name });
      if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    }
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    const filter = page.locator('[data-section="data-filter"]');
    await filter.getByText('Tables (2)').waitFor({ timeout: 15000 });
    assert.equal(await filter.getByRole('button', { name: 'orders', exact: true }).count() + await filter.getByText('orders', { exact: true }).count() > 0, true);
    assert.equal(await page.locator('[data-data-management]').getByText('mv_one').count(), 0, 'the metric view is nowhere in Data Management');
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('D-180A a picked metric view is dropped from the scope and from Data filter, and only the left-out note names it', async () => {
  const VIEW = 'main.s.mv_one';
  const ui = await openUi('launch', STATE);
  const { page, pageErrors } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await idle(page);
    await page.evaluate(([prefix, view]) => {
      const key = Object.keys(localStorage).find((k) => k.startsWith(prefix));
      const saved = JSON.parse(localStorage.getItem(key));
      saved.spec.selectedCatalogs = ['main'];
      saved.spec.selectedSchemas = ['main.s'];
      saved.spec.selectedTables = [view, 'main.s.orders'];
      saved.spec.tableScopes = { [view]: { columns: ['brand'], rows: [] } };
      localStorage.setItem(key, JSON.stringify(saved));
    }, [START_DRAFT_PREFIX, VIEW]);
    await page.reload();
    await page.getByPlaceholder(BUSINESS).waitFor({ timeout: 20000 });
    await idle(page);
    for (const name of [/Advanced Settings/, /Focus on part of your data/]) {
      const toggle = page.getByRole('button', { name });
      if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    }
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    const note = page.locator('[data-scope-note="dropped"]');
    await note.waitFor({ timeout: 15000 });
    assert.equal(await note.innerText(), 'Removed the saved filters on mv_one: a metric view cannot be filtered.');
    const filter = page.locator('[data-section="data-filter"]');
    await filter.waitFor();
    assert.equal(await filter.getByText('mv_one').count(), await note.getByText('mv_one').count(), 'Data filter never lists the picked metric view; only the dropped note names it');
    assert.equal(await filter.locator('[title*="mv_one"]').count(), 0);
    await page.locator('[data-metric-views-left-out]').waitFor({ timeout: 15000 });
    assert.deepEqual(pageErrors.filter((e) => !/status of 400/.test(e)), []);
  } finally {
    await ui.close();
  }
});
