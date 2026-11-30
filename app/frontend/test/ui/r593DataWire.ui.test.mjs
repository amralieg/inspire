// REQ-593 W5/W6 (RC1-W6-06): in the real wizard, Let me choose shows the Object | Access grid on the Data step, a locked catalog has
// Request Access, a ticked catalog is the launch scope (Review shows it, the launch sends it) and the old picker is not a second list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const next = (dialog) => dialog.getByRole('button', { name: 'Next', exact: true });
const mount = (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [
    { name: 'alpha', readable: true, inspire_readable: true },
    { name: 'locked', readable: false, inspire_readable: false },
  ], truncated: false }));
};

test('REQ-593 W5/W6: the choose flow Data step is the Object | Access grid and its ticks are the launch scope (must-fail on the base)', async () => {
  const ui = await openUi('choose', EMPTY, '', { mount });
  const { page, made } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="kind"] [data-wiz-kind="choose"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="business"]').getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await next(dialog).click();
    const data = dialog.locator('[data-wiz-step="data"]');
    const grid = data.getByRole('table');
    await grid.waitFor({ timeout: 15000 });
    assert.deepEqual((await grid.getByRole('columnheader').allInnerTexts()).map((h) => h.trim()), ['Object', 'Access']); // (a)
    assert.equal(await data.getByRole('button', { name: /Request Access/ }).count(), 1, 'the locked catalog has Request Access'); // (b)
    assert.equal(await data.locator('button[title="alpha"]').count(), 0, 'no second catalog list from the old picker'); // (d)
    assert.equal(await data.getByRole('table').count(), 1, 'one list');
    await data.getByRole('checkbox', { name: 'alpha', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once a catalog is ticked', 15000);
    for (let i = 0; i < 3; i += 1) await next(dialog).click();
    const review = dialog.locator('[data-wiz-step="review"]');
    await review.waitFor();
    assert.match(await review.innerText(), /alpha/, 'Review shows the ticked catalog'); // (c)
    await dialog.locator('[data-wiz-start]').click();
    await until(() => made.launches.length === 1, 'one run was sent', 20000);
    assert.match(String(made.launches[0].params['01_uc_metadata']), /^alpha/, 'the launch reads the grid ticks');
  } finally { await ui.close(); }
});
