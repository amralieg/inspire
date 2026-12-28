// REQ-413 (Amr 18 Nov: "I do not want inspire to miss any transaction tables"): a business table no use case uses, and a table whose signal columns no
// use case reads, are each stated with their reason in the real Results page after the run, so nothing is dropped silently.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const withCoverage = (results) => ({ ...REVIEW_STATE, results: { ...REVIEW_STATE.results, ...results } });
const open = async (results) => {
  const ui = await openUi('results', withCoverage(results));
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
  await ui.page.getByRole('navigation', { name: 'Results sections' }).getByRole('tab', { name: /^Overview\b/ }).click();
  return ui;
};

test('REQ-413: the Overview names each unused table with its reason and the used count, and each table whose signal columns no use case reads', async () => {
  const ui = await open({
    table_coverage: { business: 6, used: 4, reasons: { 'main.s.refunds': 'no join key to a used table' }, reference_reasons: { 'main.s.regions': 'joins main.s.orders' } },
    signal_column_gaps: { 'main.s.orders': ['total_price', 'customer_email'] },
  });
  try {
    const note = ui.page.locator('[data-table-coverage]');
    await note.waitFor({ timeout: 15000 });
    const text = (await note.innerText()).replace(/\s+/g, ' ');
    assert.match(text, /4 of 6 business tables appear in a use case/);
    assert.match(text, /main\.s\.refunds \(business\): no join key to a used table/);
    assert.match(text, /main\.s\.regions \(reference\): joins main\.s\.orders/);
    const gaps = (await ui.page.locator('[data-signal-column-gaps]').innerText()).replace(/\s+/g, ' ');
    assert.match(gaps, /main\.s\.orders: total_price, customer_email/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-413: a run that used every business table shows neither readout', async () => {
  const ui = await open({ table_coverage: { business: 6, used: 6, reasons: {} }, signal_column_gaps: {} });
  try {
    await ui.page.locator('[data-executive-summary]').waitFor();
    assert.equal(await ui.page.locator('[data-table-coverage], [data-signal-column-gaps]').count(), 0);
  } finally { await ui.close(); }
});
