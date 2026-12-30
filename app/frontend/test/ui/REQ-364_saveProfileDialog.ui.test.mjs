import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-364 (Amr): Run opens a dialog offering to save the settings as a business profile; Yes saves it and the run starts either way.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const STATE = {
  catalogs: ['main'],
  schemas: { main: ['s'] },
  tables: { 'main.s': ['orders'] },
};
const dialog = (page) => page.locator('[data-launch-save-profile]');
const runButton = (page) => page.getByRole('button', { name: 'Start run' });

async function fillForm(page) {
  await runButton(page).waitFor({ timeout: 20000 });
  await page.getByPlaceholder(BUSINESS).fill('Draft Corp');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await idle(page);
}

test('REQ-364: Run opens the save-as-business-profile dialog before anything runs; Save and run saves the settings and then starts the run', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await fillForm(page);
    await runButton(page).click();
    await dialog(page).waitFor({ timeout: 10000 });
    assert.equal(await page.getByText('Save these settings as a business profile?', { exact: true }).count(), 1);
    assert.equal(made.launches.length, 0, 'nothing runs before the answer');
    await page.locator('[data-launch-save-run]').click();
    await until(() => made.launches.length === 1, 'the run was sent once');
    assert.deepEqual(made.state.profileSaves.map((b) => b.business_name), ['Draft Corp'], 'the settings were saved as a profile');
    assert.equal(made.launches[0].profile_id, 'profile-1', 'the run is linked to the saved profile');
  } finally {
    await ui.close();
  }
});

test('REQ-364 (must-keep): the answer No still starts the same run, and saves nothing', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await fillForm(page);
    await runButton(page).click();
    await dialog(page).waitFor({ timeout: 10000 });
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => made.launches.length === 1, 'the run started without saving');
    assert.deepEqual(made.state.profileSaves || [], [], 'no profile was saved');
    assert.equal(made.launches[0].profile_id, undefined);
  } finally {
    await ui.close();
  }
});
