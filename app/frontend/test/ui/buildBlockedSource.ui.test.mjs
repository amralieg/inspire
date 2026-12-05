// RC5-BLD-04: Review & build with a source Inspire cannot share keeps the warning, shows no blocking section and no GRANT box, and Build stays on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi, until, BUILD_IT } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const READS = { tables: [{ table: 'main.s.orders', owner: 'data-eng' }], text: 'go/inspire cannot share main.s.orders (owned by data-eng) with the App this build makes' };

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

test('RC5-BLD-02: a refused plan check never opens Permission Required by itself', async () => {
  const ui = await openUi('wizard', { me: { userName: OWNER, displayName: 'Owner' } });
  const { page } = ui;
  try {
    let refused = 0;
    await page.route('**/api/inspire/implement/plan**', async (route) => {
      refused += 1;
      await route.fulfill({ status: 403, json: { error: 'the build cannot read main.s.orders: builds run as the App app-x', app_unreadable: { tables: [{ table: 'main.s.orders' }] }, permissions: [{ principal: 'app-x', statements: ['GRANT SELECT ON TABLE main.s.orders TO `app-x`;'] }] } });
    });
    await goToStep(page, 'Review & build');
    await until(async () => refused > 0, 'plan was refused');
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('[data-permission-dialog]').count(), 0);
  } finally { await ui.close(); }
});
