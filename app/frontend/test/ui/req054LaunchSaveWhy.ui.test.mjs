import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const STATE = { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } };

test('REQ-054: Save and run is off with no profile name and says what is missing; naming the profile removes the reason and enables it', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    const run = page.getByRole('button', { name: 'Start run' });
    await run.waitFor({ timeout: 20000 });
    await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Draft Business');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await idle(page);
    await run.click();
    const dialog = page.locator('[data-launch-save-profile]');
    await dialog.waitFor({ timeout: 10000 });
    const save = page.locator('[data-launch-save-run]');
    await dialog.locator('[data-launch-profile-name]').fill('');
    await until(async () => await save.isDisabled(), 'save is off with no name');
    assert.match(await dialog.locator('[data-save-why]').innerText(), /Name the profile/);
    assert.match(await save.getAttribute('title'), /Name the profile/);
    await dialog.locator('[data-launch-profile-name]').fill('Acme');
    await until(async () => !(await save.isDisabled()), 'save is on with a name');
    assert.equal(await dialog.locator('[data-save-why]').count(), 0);
  } finally {
    await ui.close();
  }
});
