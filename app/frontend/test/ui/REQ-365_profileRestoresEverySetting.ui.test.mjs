import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const STATE = {
  catalogs: ['main', 'samples'],
  schemas: { main: ['s', 'x'], samples: ['bakehouse'] },
  tables: { 'main.s': ['orders', 'customers'], 'main.x': ['stock'], 'samples.bakehouse': ['sales'] },
};
const PARAMS = {
  '00_business_name': 'Globex', '03_discovery_type': 'Light Discovery', '04_table_election': 'Let go/inspire decide', '05_use_cases_quality': 'Best',
  '06_business_domains': 'finance, risk', '08_generation_instructions': 'Avoid churn topics', '11_generation_path': '',
  '13_generate_genie_code_for': '5', '15_operation': 'Discover Use Cases', '16_best_of_best_count': '',
};
const SPEC = {
  params: PARAMS,
  genChecks: { 'PDF Catalog': true, Presentation: true, Excel: false },
  priorityChecks: {},
  customPriorities: ['Margin first'],
  strategyBase: '',
  selectedCatalogs: ['main'],
  wholeCatalogs: [],
  selectedSchemas: [],
  selectedTables: ['main.s.orders', 'main.s.customers'],
  tableScopes: {},
  dataFilterLabel: { on: false, text: null },
  electionTouched: true, discoveryTouched: true, strategyTouched: true, prioritiesTouched: true,
};
const PROFILE = { profile_id: 'profile-9', name: 'Globex finance', business_name: 'Globex', updated_by: 'amr@x', updated_at: '2026-11-16T09:00:00Z', spec: SPEC };

test('REQ-365: picking a saved profile restores every saved parameter and table, so the run sends exactly what the profile saved', async () => {
  const ui = await openUi('launch', { ...STATE, profiles: [PROFILE] });
  const { page, made } = ui;
  try {
    await page.getByRole('button', { name: 'Start run' }).waitFor({ timeout: 20000 });
    await page.locator('[data-launch-profile] [data-option-card="profile-9"]').click();
    await until(async () => (await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').inputValue()) === 'Globex', 'the business name is restored');
    const name = await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').boundingBox();
    const list = await page.locator('[data-launch-profile]').first().boundingBox();
    assert.ok(list.x >= name.x + name.width - 1, 'the profile list sits to the right of the business name');
    assert.ok(list.y < name.y + name.height && name.y < list.y + list.height, 'the profile list sits on the business name row');
    await page.getByRole('button', { name: 'Start run' }).click();
    await until(() => made.launches.length === 1, 'the run was sent once');
    const sent = made.launches[0];
    assert.equal(sent.profile_id, 'profile-9');
    const changed = Object.entries(PARAMS).filter(([key, value]) => value !== '' && sent.params[key] !== value).map(([key]) => [key, sent.params[key]]);
    assert.deepEqual(changed, [], 'every saved parameter comes back as the profile saved it');
    assert.equal(sent.params['01_uc_metadata'], 'main.s.orders,main.s.customers', 'every saved table reaches the run');
    assert.deepEqual(Object.keys(sent.params).filter((key) => /^09_/.test(key)), [], 'the saved PDF Catalog, Presentation and Excel choices add no output option to the run (FX-116 retired it)');
    assert.match(sent.params['10_strategic_context'], /Margin first/, 'the saved custom priority reaches the run');
  } finally {
    await ui.close();
  }
});
