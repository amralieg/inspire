import test from 'node:test';
import assert from 'node:assert/strict';
import { built } from './implementFixtures.js';
import { closeAsset, closeBrowser, expandBuild, idle, openAsset, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const GRANT = 'GRANT SELECT ON TABLE `main`.`inspire`.`out_summary` TO `app-sp`';
const RAW = "[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table 'main.inspire.out_summary'.";

const base = built();
const BUILT = { ...base, status: 'ready', change_classes: 'outputs', result_rows: '3', last_preview_run_id: '9001', job_id: '77',
  asset_status: JSON.stringify({ notebook: { spec_version: 2, modified_at: 1 }, ai_reasoning: { state: 'ready', spec_version: 2 }, value_formula: { state: 'ready', spec_version: 2 } }) };

const refuse = async (page) => {
  await page.route('**/api/inspire/implement/money*', (route) => route.fulfill({ status: 403, contentType: 'application/json',
    body: JSON.stringify({ error: RAW, permissions: [{ statements: [GRANT], instructions: [], steps: [], principal: 'app-sp', why: 'The App reads this result table.' }] }) }));
};

test('REQ-1232: the refused result table names the exact grant in the dialog, shows no raw refusal anywhere, and the dialog never blocks the Build page', async () => {
  const ui = await openUi('implement', { history: [BUILT] }, '', { init: refuse });
  const { page } = ui;
  try {
    const dialog = page.locator('[data-permission-dialog=""]');
    await dialog.waitFor({ timeout: 15000 });
    assert.ok((await dialog.innerText()).includes(GRANT), 'the dialog names the exact missing grant');
    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    const heading = page.getByRole('heading', { name: 'Build', exact: true });
    await heading.waitFor();
    await page.locator('[data-asset-tile="notebook"] [data-tile-versions]').waitFor({ timeout: 15000 });
    await closeAsset(page);
    await expandBuild(page);
    const panel = await openAsset(page, 'notebook');
    await panel.getByRole('tablist', { name: 'Pick a part', exact: true }).getByRole('tab', { name: 'Value at stake, Ready', exact: true }).click();
    await panel.locator('[data-vibe-card="value_formula"]').waitFor({ timeout: 15000 });
    await idle(page);
    assert.equal(await page.locator('[data-permission-dialog=""]').count(), 0, 'the dialog stays closed once dismissed');
    const text = await page.locator('body').innerText();
    assert.ok(!/INSUFFICIENT_PERMISSIONS|does not have SELECT on Table|could not read the .* of the last run/.test(text), 'no raw refusal on the Build page');
    assert.ok(await page.locator('[data-asset-tile="notebook"]').first().isVisible(), 'the Build page stays usable');
  } finally {
    await ui.close();
  }
});
