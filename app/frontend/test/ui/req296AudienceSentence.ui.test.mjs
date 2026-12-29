import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { STUDIO_STATE, built } from './implementFixtures.js';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const { opensAppSentence } = createRequire(import.meta.url)('../../../backend/lib/inspireImplement.js');
const STATEMENT = 'GRANT SELECT ON TABLE `main`.`s`.`orders` TO `admins`';

const withWhy = (principal) => {
  const row = built({ status: 'ready_with_warnings' });
  const assets = JSON.parse(row.asset_status);
  assets.permissions = [{ statements: [STATEMENT], instructions: [], principal, why: opensAppSentence(principal, 'riverside-assets') }];
  return { ...row, asset_status: JSON.stringify(assets) };
};

async function dialogText(principal) {
  const ui = await openUi('implement', { ...STUDIO_STATE, history: [withWhy(principal)] });
  try {
    await ui.page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    const note = ui.page.locator('[data-permission-note]');
    await note.waitFor({ timeout: 15000 });
    const inline = await note.innerText();
    await note.getByRole('button', { name: 'See the grant', exact: true }).click();
    const dialog = ui.page.locator('[data-permission-dialog=""]');
    await dialog.waitFor({ timeout: 15000 });
    const text = await dialog.innerText();
    assert.deepEqual(ui.pageErrors, []);
    return { inline, text };
  } finally {
    await ui.close();
  }
}

test('REQ-296: a group audience reads as People in <group> open the App, in the note and in the Permission Required dialog, never "<group> opens"', async () => {
  const { inline, text } = await dialogText('admins');
  assert.match(inline, /People in admins open the App riverside-assets/);
  assert.match(text, /Permission Required\s+People in admins open the App riverside-assets and read its data with their own access/);
  assert.doesNotMatch(inline + text, /(^|\s)admins opens/);
});

test('REQ-296: one person audience reads as their own name in the note', async () => {
  const { inline } = await dialogText('new.viewer@x');
  assert.match(inline, /new\.viewer@x opens the App riverside-assets/);
  assert.doesNotMatch(inline, /People in new\.viewer@x/);
});
