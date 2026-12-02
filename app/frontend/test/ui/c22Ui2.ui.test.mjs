// c22 ui2: proposal#22 profile cards on Start, home#12 portfolio tile affordance (proposal#16 is met by T-606-19 in c19Ux4Steps).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const STATE = { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } };
const prof = (n) => ({ profile_id: `profile-${n}`, name: `Profile ${n}`, business_name: `Biz ${n}`, updated_by: 'amr@x', updated_at: '2026-11-16T09:00:00Z',
  spec: { params: { '00_business_name': `Biz ${n}` }, genChecks: {}, priorityChecks: {}, customPriorities: [], selectedCatalogs: [], wholeCatalogs: [], selectedSchemas: [], selectedTables: [], tableScopes: {} } });

async function openLaunch(count) {
  const ui = await openUi('launch', { ...STATE, profiles: Array.from({ length: count }, (_, i) => prof(i + 1)) });
  await ui.page.getByRole('button', { name: 'Start run' }).waitFor({ timeout: 20000 });
  return ui;
}

test('proposal#22: 1-6 saved profiles show as cards with No profile first; 7+ fall back to a combobox', async () => {
  const ui = await openLaunch(2);
  try {
    const { page } = ui;
    const group = page.locator('[data-launch-profile]');
    await group.locator('[data-option-card="profile-2"]').waitFor({ timeout: 10000 });
    assert.equal(await group.locator('select').count() + await page.locator('select[data-launch-profile]').count(), 0, 'no select at 2 profiles');
    const ids = await group.locator('[data-option-card]').evaluateAll((els) => els.map((e) => e.getAttribute('data-option-card')));
    assert.deepEqual(ids, ['', 'profile-1', 'profile-2'], 'No profile first, then each saved profile');
    assert.match(await group.locator('[data-option-card="profile-1"]').innerText(), /Profile 1[\s\S]*amr@x/, 'name and who/when it was saved');
    await group.locator('[data-option-card="profile-1"]').click();
    await page.locator('[data-launch-profile-note]').waitFor({ timeout: 10000 });
    assert.equal(await group.locator('[data-option-card="profile-1"]').getAttribute('aria-checked'), 'true');
  } finally { await ui.close(); }
  const many = await openLaunch(7);
  try {
    await many.page.locator('select[data-launch-profile]').waitFor({ timeout: 10000 });
    assert.equal(await many.page.locator('[data-option-card]').count(), 0, 'no cards at 7 profiles');
  } finally { await many.close(); }
});

test('home#12: live portfolio tiles show a chevron, and the pressed tile keeps no stale ring', async () => {
  const ui = await openUi('app', REVIEW_STATE, '', { mount: (app) => {
    app.get('/api/defaults', (_req, res) => res.json({ envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' }));
    app.get('/api/showcase', (_req, res) => res.json({}));
  } });
  try {
    const { page } = ui;
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    const tile = (k) => page.locator(`button[data-portfolio-card="${k}"]`);
    await tile('runs').waitFor({ timeout: 20000 });
    assert.equal(await tile('runs').locator('[data-card-chevron]').count(), 1, 'a live tile shows a chevron');
    const edge = (k) => tile(k).evaluate((el) => getComputedStyle(el).borderTopColor);
    await tile('runs').click();
    await page.locator('[data-run-filter]').waitFor();
    assert.equal(await edge('runs'), await edge('businesses'), 'the pressed tile keeps no ring of its own');
  } finally { await ui.close(); }
});

test('T-UX-W3: 3 saved profiles show as cards and 8 as the dropdown', async () => {
  const few = await openLaunch(3);
  try {
    await few.page.locator('[data-launch-profile] [data-option-card="profile-3"]').waitFor({ timeout: 10000 });
    assert.equal(await few.page.locator('select[data-launch-profile]').count(), 0, 'no dropdown at 3 profiles');
    assert.equal(await few.page.getByRole('searchbox', { name: 'Search profiles' }).count(), 0, 'no search box at 3 profiles');
  } finally { await few.close(); }
  const many = await openLaunch(8);
  try {
    await many.page.locator('select[data-launch-profile]').waitFor({ timeout: 10000 });
    assert.equal(await many.page.locator('[data-option-card]').count(), 0, 'no cards at 8 profiles');
    const box = many.page.getByRole('searchbox', { name: 'Search profiles' });
    assert.equal(await box.getAttribute('placeholder'), 'Search 8 profiles');
    await box.fill('profile 3');
    assert.deepEqual(await many.page.locator('select[data-launch-profile] option').evaluateAll((o) => o.map((x) => x.value)), ['', 'profile-3']);
    await many.page.getByRole('button', { name: 'Profile 2', exact: true }).click();
    await many.page.waitForFunction(() => document.querySelector('select[data-launch-profile]').value === 'profile-2', null, { timeout: 10000 });
  } finally { await many.close(); }
});
