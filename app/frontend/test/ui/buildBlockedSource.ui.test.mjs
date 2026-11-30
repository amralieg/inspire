// RC5-BLD-04: Review & build with a source Inspire cannot share keeps the warning, shows no blocking section and no GRANT box, and Build stays on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi, until, BUILD_IT } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const READS = { tables: [{ table: 'main.s.orders', owner: 'data-eng' }], text: 'Inspire cannot share main.s.orders (owned by data-eng) with the App this build makes' };

test('RC5-BLD-04: the warning shows, no blocking section or GRANT box, and Build is on', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page } = ui;
  try {
    await page.route('**/api/inspire/implement/plan**', async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      await route.fulfill({ response, json: { ...json, summary: { ...json.summary, app_reads: READS } } });
    });
    await goToStep(page, 'Review & build');
    await page.getByRole('note', { name: 'Data the new App cannot read' }).waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-app-reads-blocking]').count(), 0);
    assert.equal(await page.locator('[data-app-reads-grant]').count(), 0);
    await until(async () => !(await page.getByRole('button', { name: BUILD_IT, exact: true }).isDisabled()), 'Build is on');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
