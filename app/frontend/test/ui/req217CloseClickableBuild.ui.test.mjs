// REQ-217: on the real Build page the Permission Required dialog's Close is uncovered and clickable within 10 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, built } from './implementFixtures.js';
import { closeBrowser, expandBuild, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const SP = 'app-sp-2';
const CATALOG = 'GRANT USE CATALOG ON CATALOG `main` TO `app-sp-2`';
const SCHEMA = 'GRANT USE SCHEMA ON SCHEMA `main`.`s` TO `app-sp-2`';
const SELECT = 'GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp-2`';
const METADATA = 'GRANT READ METADATA ON TABLE `main`.`s`.`orders` TO `app-sp-2`';

const unreadBuild = () => {
  const row = built({ status: 'ready_with_warnings' });
  const assets = JSON.parse(row.asset_status);
  assets.app.unread = { app: SP, tables: [{ table: 'main.s.orders', owner: 'data-eng', grants: [CATALOG, SCHEMA, SELECT, METADATA] }] };
  return { ...row, asset_status: JSON.stringify(assets) };
};

const state = {
  ...STUDIO_STATE,
  history: [unreadBuild()],
  forwardedToken: 'person-tok',
  tokenKind: 'app',
  abacUnreadable: (token) => token === 'tok',
  workspace: ({ token, path }) => (path.includes('/scim/v2/Me')
    ? [token === 'tok' ? { displayName: 'inspire-manual', applicationId: SP } : { userName: 'owner@example.com', displayName: 'Owner' }]
    : undefined),
  statements: {
    'system.information_schema.catalogs': () => ({ rows: [
      { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'owner@example.com' },
      { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'owner@example.com' },
    ] }),
  },
};

test('the Close on the Build page Permission Required dialog is not covered and clicks within 10 s', async () => {
  const ui = await openUi('implement', state);
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await expandBuild(page);
    const card = page.getByRole('region', { name: 'The App cannot read part of its data' });
    await card.waitFor();
    const see = card.locator('[data-app-reads-primary="copy"]');
    await see.waitFor({ timeout: 15000 });
    await see.click();
    const dialog = page.locator('[data-permission-dialog=""]');
    await dialog.waitFor({ timeout: 15000 });
    const close = dialog.getByRole('button', { name: 'Close' }).first();
    const box = await close.boundingBox();
    assert.ok(box, 'Close has a box');
    const top = await page.evaluate(({ x, y }) => {
      const e = document.elementFromPoint(x, y);
      const b = e && e.closest('button');
      return { isClose: !!b && /^Close$/i.test((b.getAttribute('aria-label') || b.textContent || '').trim()), inDialog: !!(e && e.closest('[data-permission-dialog]')) };
    }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
    assert.deepEqual(top, { isClose: true, inDialog: true }, 'nothing covers the centre of Close');
    await close.click({ timeout: 10000 });
    assert.equal(await dialog.count(), 0, 'Close dismisses the dialog');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
