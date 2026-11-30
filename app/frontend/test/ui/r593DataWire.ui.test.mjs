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
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'alpha', schemas: 1, tables: 3 }] }));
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

test('REQ-593 W6: the choose flow Data step shows the table-count guidance above the threshold and not below it (must-fail on 0c880e05e)', async () => {
  const names = Array.from({ length: 11 }, (_v, i) => `t${String(i).padStart(2, '0')}`);
  const state = { ...EMPTY, catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': names }, columnsByTable: {}, statements: {}, primaryKeys: [] };
  const ui = await openUi('choose', state, '');
  const { page } = ui;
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
    await data.getByRole('button', { name: 'Expand main', exact: true }).click();
    await data.getByRole('button', { name: 'Expand main.s', exact: true }).click();
    const warn = data.getByRole('status').filter({ hasText: /will likely take longer/ });
    for (const t of names.slice(0, 10)) await data.getByRole('checkbox', { name: `main.s.${t}`, exact: true }).check();
    assert.equal(await warn.count(), 0, 'ten tables: no guidance');
    await data.getByRole('checkbox', { name: `main.s.${names[10]}`, exact: true }).check();
    await until(async () => (await warn.count()) === 1, 'eleven tables: the guidance shows in the Data step', 10000);
    assert.match(await warn.innerText(), /11 tables/);
    await data.getByRole('checkbox', { name: `main.s.${names[10]}`, exact: true }).uncheck();
    await until(async () => (await warn.count()) === 0, 'back to ten: the guidance is gone', 10000);
  } finally { await ui.close(); }
});
