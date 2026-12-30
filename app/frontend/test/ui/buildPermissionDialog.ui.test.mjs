import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, built } from './implementFixtures.js';
import { closeBrowser, expandBuild, openUi, sqlStatementsOf, until } from './uiSupport.mjs';

test.after(closeBrowser);

const PERSON = 'person-tok';
const SP = 'app-sp-2';
const CATALOG = 'GRANT USE CATALOG ON CATALOG `main` TO `app-sp-2`';
const SCHEMA = 'GRANT USE SCHEMA ON SCHEMA `main`.`s` TO `app-sp-2`';
const METADATA = 'GRANT READ METADATA ON TABLE `main`.`s`.`orders` TO `app-sp-2`';
const SELECT_RETURNS = 'GRANT SELECT ON TABLE `main`.`s`.`returns` TO `app-sp-2`';
const METADATA_RETURNS = 'GRANT READ METADATA ON TABLE `main`.`s`.`returns` TO `app-sp-2`';
const SELECT = 'GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp-2`';
const DENIED = "[PERMISSION_DENIED] User does not have MANAGE on Catalog 'main'.";

const unreadBuild = ({ appFailed = false } = {}) => {
  const row = built({ status: 'ready_with_warnings' });
  const assets = JSON.parse(row.asset_status);
  assets.app.unread = { app: SP, tables: [{ table: 'main.s.orders', owner: 'data-eng', grants: [CATALOG, SCHEMA, SELECT, METADATA] },
    { table: 'main.s.returns', owner: 'data-eng', grants: [CATALOG, SCHEMA, SELECT_RETURNS, METADATA_RETURNS] }] };
  if (appFailed) assets.app = { ...assets.app, state: 'failed', error: 'the App could not be given read access to 1 source table' };
  return { ...row, asset_status: JSON.stringify(assets) };
};

function grantsWorkspace(catalogMine) {
  const held = new Set();
  const grants = [];
  const rows = () => [
    { level: 'catalog', privilege: 'OWNER', principal: catalogMine ? 'owner@example.com' : 'admins', mine: String(catalogMine), me: 'owner@example.com' },
    { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'owner@example.com' },
    { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'owner@example.com' },
    { level: 'schema', privilege: 'MANAGE', principal: 'owner@example.com', mine: 'true', me: 'owner@example.com' },
    ...[...held].map((sql) => {
      const [, privilege, level] = /^GRANT (USE CATALOG|USE SCHEMA|SELECT|READ METADATA) ON (\w+)/.exec(sql);
      return { level: level.toLowerCase(), privilege, principal: SP, mine: 'false', me: 'owner@example.com' };
    }),
  ];
  return {
    grants,
    state: {
      ...STUDIO_STATE,
      history: [unreadBuild()],
      forwardedToken: PERSON,
      tokenKind: 'app',
      abacUnreadable: (token) => token === 'tok' && !held.has(METADATA),
      workspace: ({ token, path }) => (path.includes('/scim/v2/Me')
        ? [token === 'tok' ? { displayName: 'inspire-manual', applicationId: SP } : { userName: 'owner@example.com', displayName: 'Owner' }]
        : undefined),
      statements: {
        'system.information_schema.catalogs': () => ({ rows: rows() }),
        'GRANT ': (sql, _p, token) => {
          grants.push([sql, token]);
          if (sql.includes(' ON CATALOG ') && !catalogMine) throw new Error(DENIED);
          held.add(sql);
          return { rows: [] };
        },
      },
    },
  };
}

test('Check again on an unreadable build opens See the grant, with the full read set for each table and the copy', async () => {
  const w = grantsWorkspace(false);
  const ui = await openUi('implement', w.state);
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    // REQ-406: Permission Required never opens by itself on load; it opens from See the grant.
    const dialog = page.locator('[data-permission-dialog=""]');
    await page.waitForTimeout(1500);
    assert.equal(await dialog.count(), 0, 'no dialog on load');
    await expandBuild(page);
    const card = page.getByRole('region', { name: 'The App cannot read part of its data' });
    await card.waitFor();
    await card.getByRole('button', { name: 'Check again' }).click();
    await card.locator('[data-app-reads-result="check"]').waitFor();
    // Check again shows the same grants the card showed, so Permission Required does not open a second time.
    await page.waitForTimeout(800);
    assert.equal(await page.locator('[data-permission-dialog=""]').count(), 0, 'Check again reopens nothing for the same grants');
    const see = card.locator('[data-app-reads-primary="copy"]');
    await see.waitFor({ timeout: 15000 });
    await see.click();
    await dialog.waitFor({ timeout: 15000 });
    assert.match(await dialog.locator('#permission-required-title').innerText(), /^Permission Required$/);
    const statements = sqlStatementsOf(await dialog.locator('[data-permission-statements=""]').textContent());
    assert.deepEqual(statements, [CATALOG, SCHEMA, SELECT, METADATA, SELECT_RETURNS, METADATA_RETURNS],
      'the App needs USE CATALOG, USE SCHEMA, then SELECT and READ METADATA on each table, once each (SEC-01 W3, 64d31b7a6; the same list the card shows)');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

for (const [width, height] of [[1440, 900], [1280, 800], [1280, 420]]) {
  test(`REQ-206: on Build the Permission Required dialog shows Close inside the ${width}x${height} viewport and closes with Close and with Escape`, async () => {
    const w = grantsWorkspace(false);
    const ui = await openUi('implement', w.state);
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height });
      await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
      await expandBuild(page);
      const card = page.getByRole('region', { name: 'The App cannot read part of its data' });
      await card.waitFor();
      const dialog = page.locator('[data-permission-dialog=""]');
      const open = async () => {
        const see = card.locator('[data-app-reads-primary="copy"]');
        await see.waitFor({ timeout: 15000 });
        await see.click();
        await dialog.waitFor({ timeout: 15000 });
      };
      await open();
      const box = await dialog.getByRole('button', { name: 'Close' }).first().boundingBox();
      assert.ok(box && box.y >= 0 && box.y + box.height <= height && box.x + box.width <= width, `Close is inside the viewport: ${JSON.stringify(box)}`);
      await dialog.getByRole('button', { name: 'Close' }).first().click();
      assert.equal(await dialog.count(), 0, 'Close dismisses');
      await open();
      await page.keyboard.press('Escape');
      await until(async () => (await dialog.count()) === 0, 'Escape dismisses');
    } finally {
      await ui.close();
    }
  });
}

test('REQ-137: the Permission Required dialog shows the exact GRANT SQL, a Copy button, and tells the person to pass it on to the Databricks admin', async () => {
  const w = grantsWorkspace(false);
  const ui = await openUi('implement', w.state);
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await expandBuild(page);
    const card = page.getByRole('region', { name: 'The App cannot read part of its data' });
    await card.waitFor();
    await card.getByRole('button', { name: 'Check again' }).click();
    await card.locator('[data-app-reads-result="check"]').waitFor();
    const see = card.locator('[data-app-reads-primary="copy"]');
    await see.waitFor({ timeout: 15000 });
    await see.click();
    const dialog = page.locator('[data-permission-dialog=""]');
    await dialog.waitFor({ timeout: 15000 });
    const text = await dialog.textContent();
    assert.match(text, /GRANT USE CATALOG ON CATALOG `main` TO `app-sp-2`/, 'the exact GRANT SQL is in the dialog');
    assert.match(text, /pass it on to your Databricks admin/, 'the dialog asks the person to pass the SQL on to the admin');
    assert.equal(await dialog.getByRole('button', { name: 'Copy', exact: true }).count(), 1, 'one Copy button for the SQL');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
