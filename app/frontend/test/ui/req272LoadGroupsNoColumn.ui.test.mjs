import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPING_PROFILE as PROFILE, HARNESS_USE_CASE, OWNER } from './implementFixtures.js';
import { GROUPING_TITLE } from '../../src/lib/runScope.js';
import { closeBrowser, nextUntil, onStep, openUi, profileAt } from './uiSupport.mjs';

test.after(closeBrowser);

const NO_COLUMN_WHY = 'No column of this table can be grouped by, so there are no groups to load.';

test('REQ-272: a table with no column to group by keeps Load groups disabled and says plainly why', async () => {
  const profile = { ...PROFILE, columns: [], recommended: [], group_column: null, group_list: [], group_sizes: [], group_count: 0, suggested_groups: [], example: null };
  const useCase = { ...HARNESS_USE_CASE, analytics_technique: 'Clustering' };
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, useCase }, '', { init: profileAt([], profile) });
  try {
    await nextUntil(ui.page, 'Data groups');
    await onStep(ui.page, 'Data groups');
    const grouping = ui.page.getByRole('region', { name: GROUPING_TITLE, exact: true });
    const load = grouping.getByRole('button', { name: 'Load groups', exact: true });
    await load.waitFor();
    assert.equal(await load.isDisabled(), true);
    assert.equal(await grouping.locator('[data-load-groups-why]').textContent(), NO_COLUMN_WHY);
    assert.equal(await grouping.getByRole('combobox', { name: 'Column to load groups for', exact: true }).count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

test('REQ-272: a table with columns to group by enables Load groups, and loading a chosen column lists that column\'s groups with their records', async () => {
  const useCase = { ...HARNESS_USE_CASE, analytics_technique: 'Clustering' };
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' }, useCase }, '', { init: profileAt([], PROFILE) });
  try {
    await nextUntil(ui.page, 'Data groups');
    await onStep(ui.page, 'Data groups');
    const grouping = ui.page.getByRole('region', { name: GROUPING_TITLE, exact: true });
    const load = grouping.getByRole('button', { name: 'Load groups', exact: true });
    await load.waitFor();
    assert.equal(await load.isDisabled(), false);
    assert.equal(await grouping.locator('[data-load-groups-why]').count(), 0);
    await grouping.getByRole('combobox', { name: 'Column to load groups for', exact: true }).selectOption('region');
    await load.click();
    const rows = await grouping.getByRole('list', { name: 'Groups of region', exact: true }).locator('li').allInnerTexts();
    assert.equal(rows.length, PROFILE.column_groups.region.length);
    assert.match(rows[0], /^AMER\s+30,110$/);
    assert.equal(await grouping.getByRole('list', { name: 'Groups of country', exact: true }).count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
