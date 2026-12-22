// REQ-365 (Amr): picking a saved profile loads the same exact settings, so the person only hits run. This row-named test covers what the
// c47pin_REQ-365 test does not: a profile with picked tables AND a table link restores both and sends both on the run, unchanged and unasked.
// Must-keep: the profile's own link and tables reach the run. Must-fail (planted): a pick that restores nothing (applyForm skipped) fails it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders', 'customers'] },
};
const LINK = { from: { table: 'main.s.orders', column: 'customer_id' }, to: { table: 'main.s.customers', column: 'customer_id' }, source: 'person' };
const SPEC = {
  params: { '00_business_name': 'Acme', '06_business_domains': 'customer, order', '08_generation_instructions': 'Focus on churn' },
  genChecks: {}, priorityChecks: {}, customPriorities: [], strategyBase: '',
  selectedCatalogs: ['main'], wholeCatalogs: [], selectedSchemas: [], selectedTables: ['main.s.orders', 'main.s.customers'],
  tableScopes: {}, dataFilterLabel: { on: false, text: null }, relationships: [LINK],
  electionTouched: true, discoveryTouched: true, strategyTouched: true, prioritiesTouched: true,
};
const PROFILE = { profile_id: 'profile-9', name: 'Acme links', business_name: 'Acme', updated_by: 'amr@x', updated_at: '2026-11-16T09:00:00Z', spec: SPEC };

test('REQ-365: a picked profile restores its tables and table link, and Start run sends them with no other change', async () => {
  const ui = await openUi('launch', { ...STATE, profiles: [PROFILE] });
  const { page, made } = ui;
  try {
    await page.getByRole('button', { name: 'Start run' }).waitFor({ timeout: 20000 });
    await page.locator('[data-launch-profile] [data-option-card="profile-9"]').click();
    await until(async () => (await page.getByPlaceholder(BUSINESS).inputValue()) === 'Acme', 'the business name is restored');
    await page.getByRole('button', { name: 'Start run' }).click();
    await until(() => made.launches.length === 1, 'the run was sent once, with no question');
    const sent = made.launches[0];
    assert.equal(sent.profile_id, 'profile-9');
    assert.equal(sent.params['01_uc_metadata'].split(',').map((t) => t.trim()).sort().join(','), 'main.s.customers,main.s.orders', 'both picked tables reach the run');
    const links = JSON.parse(sent.params['18_table_relationships'] || '[]');
    assert.equal(links.length, 1, 'the profile\'s table link reaches the run');
    assert.equal(links[0].from.column, 'customer_id');
    assert.equal(sent.params['06_business_domains'], 'customer, order');
  } finally {
    await ui.close();
  }
});
