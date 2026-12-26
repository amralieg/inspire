import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const STATE = {
  catalogs: ['main', 'samples'],
  schemas: { main: ['s', 'x'], samples: ['bakehouse'] },
  tables: { 'main.s': ['orders', 'customers'], 'main.x': ['stock'], 'samples.bakehouse': ['sales'] },
};
const dialog = (page) => page.locator('[data-launch-save-profile]');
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

const MANY = Array.from({ length: 8 }, (_, i) => ({ ...SAVED_PROFILE, profile_id: `profile-${i + 1}`, name: `Acme retail ${i + 1}` }));
const select = (page) => page.locator('select[data-launch-profile]');
const shownName = (page) => select(page).evaluate((el) => el.options[el.selectedIndex].text);

test('with 7 or more profiles the dropdown shows the restored profile name, not "No profile", then "(changed)" once a setting changes and "No profile" once cleared (REQ-390)', async () => {
  const ui = await openUi('launch', { ...STATE, profiles: MANY });
  const { page, made } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).waitFor({ timeout: 20000 });
    await idle(page);
    await select(page).selectOption('profile-3');
    await until(async () => (await page.getByPlaceholder(BUSINESS).inputValue()) === 'Acme', 'the business name is restored');
    assert.equal(await shownName(page), 'Acme retail 3');
    await page.getByPlaceholder(BUSINESS).fill('Acme Two');
    await until(async () => (await shownName(page)) === 'Acme retail 3 (changed)', 'the dropdown says the profile changed');
    await select(page).selectOption('');
    await until(async () => (await shownName(page)) === 'No profile', 'clearing shows No profile');
    await select(page).selectOption('profile-3');
    await until(async () => (await shownName(page)) === 'Acme retail 3', 'restored again');
    made.state.profiles = made.state.profiles.filter((p) => p.profile_id !== 'profile-3');
    await page.reload();
    await page.getByPlaceholder(BUSINESS).waitFor({ timeout: 20000 });
    await idle(page);
    assert.equal(await shownName(page), 'Acme retail 3', 'the loaded profile stays named after a reload that no longer lists it');
  } finally {
    await ui.close();
  }
});
