// REQ-1234: the Discover wizard must still be open, with its answers, after the page reloads at #/start (a lapsed sign-in reloads the page
// once; before the fix the wizard was gone and the Home dashboard showed), and it must stay closed once it was closed or left.
// Fail-first: on the code before the fix the first test fails (no dialog after the reload).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };

async function open(opts) {
  const ui = await openUi('choose', EMPTY, '', opts);
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog };
}

test('REQ-1234: a page reload keeps the wizard open with the business name typed', async () => {
  const { ui, dialog } = await open();
  try {
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await ui.page.reload();
    const back = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await back.waitFor({ timeout: 20000 });
    await until(async () => (await back.getByPlaceholder(BUSINESS).inputValue()) === 'Example Co', 'the business name is back', 10000);
  } finally { await ui.close(); }
});

test('REQ-1234: Close ends it, a reload after that shows no wizard', async () => {
  const { ui, dialog } = await open();
  try {
    ui.page.once('dialog', (d) => d.accept());
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await until(async () => (await ui.page.getByRole('dialog', { name: WIZ_TITLE }).count()) === 0, 'the wizard closes', 10000);
    await ui.page.reload();
    await ui.page.locator('[data-start-new]').first().waitFor({ timeout: 20000 });
    assert.equal(await ui.page.getByRole('dialog', { name: WIZ_TITLE }).count(), 0);
  } finally { await ui.close(); }
});

test('REQ-1234: a reload before /api/me has answered still keeps the business name typed', async () => {
  let released = false;
  const init = (page) => page.route('**/api/me', (route) => (released ? route.continue() : undefined)); // the first page life never gets its answer
  const { ui, dialog } = await open({ init });
  try {
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    released = true;
    await ui.page.reload();
    const back = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await back.waitFor({ timeout: 20000 });
    await until(async () => (await back.getByPlaceholder(BUSINESS).inputValue()) === 'Example Co', 'the business name is back', 10000);
  } finally { await ui.close(); }
});
