// REQ-365 (pin): a saved business profile is picked from the list at the top, next to the business name; it restores every setting and Start run works with no other change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const STATE = {
  catalogs: ['main', 'samples'],
  schemas: { main: ['s', 'x'], samples: ['bakehouse'] },
  tables: { 'main.s': ['orders', 'customers'], 'main.x': ['stock'], 'samples.bakehouse': ['sales'] },
};
const dialog = (page) => page.locator('[data-launch-save-profile]');
const picker = (page) => ({ selectOption: (id) => page.locator(`[data-launch-profile] [data-option-card="${id}"]`).click(),
  inputValue: () => page.locator('[data-launch-profile] [aria-checked="true"]').getAttribute('data-option-card') }); // proposal#22: cards, not a select
const pickedLine = (page) => page.getByText('Selected Metadata', { exact: true }).locator('xpath=..');
const getStarted = (page) => page.getByRole('button', { name: 'Start run' });

// The form a profile saved from the Start page carries: every key the draft carries (a missing one would read as the default), plus the touch flags.
const SAVED_SPEC = {
  params: {
    '00_business_name': 'Acme', '03_discovery_type': 'AI Enhanced Discovery', '04_table_election': 'Let Inspire Decides', '05_use_cases_quality': 'Good',
    '06_business_domains': 'customer, order', '08_generation_instructions': 'Focus on churn', '11_generation_path': '', '12_documents_languages': 'English',
    '13_generate_genie_code_for': '0', '15_operation': 'Discover Use Cases', '16_best_of_best_count': '',
  },
  genChecks: { 'PDF Catalog': true, Presentation: true, Excel: false },
  priorityChecks: {},
  customPriorities: ['Zed priority'],
  strategyBase: '',
  selectedCatalogs: ['main'],
  wholeCatalogs: [],
  selectedSchemas: [],
  selectedTables: ['main.s.orders'],
  tableScopes: {},
  dataFilterLabel: { on: false, text: null },
  electionTouched: true,
  discoveryTouched: true,
  strategyTouched: true,
  prioritiesTouched: true,
};
const SAVED_PROFILE = { profile_id: 'profile-1', name: 'Acme retail', business_name: 'Acme', updated_by: 'amr@x', updated_at: '2026-11-16T09:00:00Z', spec: SAVED_SPEC };

test('REQ-365: the profile picker sits next to the business name; picking a profile restores every setting and Start run needs no other change', async () => {
  const ui = await openUi('launch', { ...STATE, profiles: [SAVED_PROFILE] });
  const { page, made } = ui;
  try {
    await getStarted(page).waitFor({ timeout: 20000 });
    const nameBox = await page.getByPlaceholder(BUSINESS).boundingBox();
    const pickBox = await page.locator('[data-launch-profile]').first().boundingBox();
    assert.ok(Math.abs(pickBox.y - nameBox.y) < 200, `the profile list is next to the business name (dy ${Math.abs(pickBox.y - nameBox.y)})`);
    await picker(page).selectOption('profile-1');
    await until(async () => (await page.getByPlaceholder(BUSINESS).inputValue()) === 'Acme', 'the business name is restored');
    await until(async () => /1 table/.test(await pickedLine(page).innerText()), 'the picked table is restored');
    assert.match(await page.locator('[data-launch-profile-note]').innerText(), /This run uses the profile Acme retail\./);

    await getStarted(page).click();
    await until(() => made.launches.length === 1, 'the run was sent once, with no question');
    assert.equal(await dialog(page).count(), 0, 'an unchanged profile is not asked to save again');
    const sent = made.launches[0];
    assert.equal(sent.profile_id, 'profile-1');
    assert.equal(sent.params['06_business_domains'], 'customer, order', 'a parameter the profile saved');
    assert.equal(sent.params['08_generation_instructions'], 'Focus on churn');
    assert.equal(sent.params['01_uc_metadata'], 'main.s.orders', 'the picked table reaches the run');
    assert.match(sent.params['10_strategic_context'], /Zed priority/, 'a custom priority is restored');
    assert.equal(Object.hasOwn(sent.params, '09_generation_options'), false, 'a profile saved with document ticks (before FX-116) sends no generation option');
  } finally {
    await ui.close();
  }
});

