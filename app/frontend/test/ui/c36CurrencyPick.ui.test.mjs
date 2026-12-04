// REQ-781/783 moved by REQ-789: the searchable currency picker now lives only on step 1 of the start wizard (it left the value flow).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
async function openStart() {
  const ui = await openUi('choose', EMPTY, '', { mount: () => {} });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.locator('[data-wiz-step="start"]').waitFor({ timeout: 15000 });
  const cur = dialog.getByRole('combobox', { name: /Currency/ });
  await cur.waitFor();
  return { ui, dialog, cur };
}
const draftHas = async (ui, dialog, code) => { await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co'); await until(async () => (await ui.page.evaluate(() => Object.values(sessionStorage).join('|'))).includes(`"currency":"${code}"`), `the draft holds ${code}`, 10000); };

test('REQ-783 (moved): step 1 search "euro" + Enter picks EUR; Escape keeps the old value; arrows and Enter pick; a symbol searches', async () => {
  const { ui, dialog, cur } = await openStart();
  try {
    assert.equal(await cur.inputValue(), 'USD $ US Dollar');
    await cur.click();
    await cur.fill('euro');
    assert.equal(await dialog.getByRole('option').first().innerText(), 'EUR € Euro');
    await cur.press('Escape');
    assert.equal(await dialog.getByRole('listbox').count(), 0, 'Escape closes the list');
    await dialog.waitFor();
    assert.equal(await cur.inputValue(), 'USD $ US Dollar', 'Escape keeps the old value');
    await cur.fill('dirham');
    assert.deepEqual((await dialog.getByRole('option').allInnerTexts()).map((t) => t.slice(0, 3)), ['AED', 'MAD']);
    await cur.fill('euro'); await cur.press('Enter');
    assert.equal(await cur.inputValue(), 'EUR € Euro');
    await cur.focus();
    await cur.press('ArrowDown'); await cur.press('ArrowDown');
    await cur.press('Enter');
    assert.notEqual(await cur.inputValue(), 'EUR € Euro', 'arrow keys move and Enter picks');
    await cur.fill('€'); await cur.press('Enter');
    assert.equal(await cur.inputValue(), 'EUR € Euro');
    await draftHas(ui, dialog, 'EUR');
  } finally { await ui.close(); }
});

test('REQ-783 (moved): a click on an option picks it, inside the modal', async () => {
  const { ui, dialog, cur } = await openStart();
  try {
    await cur.fill('swiss');
    await dialog.getByRole('option', { name: /^CHF/ }).click();
    assert.equal(await cur.inputValue(), 'CHF Swiss Franc');
  } finally { await ui.close(); }
});

test('REQ-783 (moved): step 1 searching "yen" and picking JPY with the keyboard; Escape keeps the old currency', async () => {
  const { ui, dialog, cur } = await openStart();
  try {
    assert.match(await cur.inputValue(), /^USD\b/);
    await cur.fill('yen'); await cur.press('Escape');
    assert.match(await cur.inputValue(), /^USD\b/, 'Escape keeps the old value');
    await dialog.waitFor();
    await cur.fill('yen');
    assert.match(await dialog.getByRole('option').first().innerText(), /^JPY ¥ Japanese Yen/);
    await cur.press('Enter');
    assert.equal(await cur.inputValue(), 'JPY ¥ Japanese Yen');
    await draftHas(ui, dialog, 'JPY');
  } finally { await ui.close(); }
});
