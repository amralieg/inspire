// D-UGW-4A: the Start page shows the same model-access block (the exact admin steps) the App's self-check recorded and the installer prints.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const STATE = { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } };
const APP = '11111111-2222-3333-4444-555555555555';
const WORLDS = JSON.parse(readFileSync(new URL('../../../backend/test/support/modelAccessWorlds.json', import.meta.url), 'utf8')).worlds
  .filter((w) => w.expected.blocked);

for (const world of WORLDS) {
  test(`Start shows every admin step of the blocked model setup ${world.setup} (${world.id}) in the Permission Required dialog`, async () => {
    const steps = world.expected.steps.map((s) => s.replace('<principal>', APP));
    assert.ok(steps.length > 0);
    const ui = await openUi('launch', { ...STATE, checkPermissions: [{ statements: [], principal: APP, instructions: steps }] });
    const { page } = ui;
    try {
      await page.getByPlaceholder(BUSINESS).fill('Acme');
      await page.locator('button[title="main"]').click();
      await page.locator('button[title="s"]').click();
      await page.locator('button[title="orders"]').click();
      await idle(page);
      await until(async () => !(await page.getByRole('button', { name: 'Start run' }).isDisabled()), 'Get Started opens');
      await page.getByRole('button', { name: 'Start run' }).click();
      await page.locator('[data-launch-run-unsaved]').click();
      const dialog = page.locator('[data-permission-dialog=""]');
      await dialog.waitFor({ timeout: 15000 });
      const shown = await dialog.innerText();
      for (const step of steps) assert.ok(shown.includes(step), `the dialog shows: ${step}`);
    } finally {
      await ui.close();
    }
  });
}
