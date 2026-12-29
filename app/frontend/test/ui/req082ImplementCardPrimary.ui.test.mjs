import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, built } from './implementFixtures.js';
import { closeBrowser, expandBuild, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = 'owner@example.com';
const BOB = 'bob@example.com';
const VIEW = 'main.s.orders_scope';
const CARD = 'The App cannot read part of its data';

const userBuild = () => {
  const row = built({ status: 'ready' });
  const assets = JSON.parse(row.asset_status);
  assets.app.views = [VIEW];
  assets.app.access_mode = 'user';
  return { ...row, asset_status: JSON.stringify(assets) };
};

const state = () => {
  const held = {};
  const rows = () => [
    { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: ME },
    { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: ME },
    { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: ME },
    { level: 'schema', privilege: 'MANAGE', principal: ME, mine: 'true', me: ME },
    ...Object.entries(held).flatMap(([principal, privileges]) => privileges.map((privilege) => ({
      level: privilege === 'USE CATALOG' ? 'catalog' : privilege === 'USE SCHEMA' ? 'schema' : 'table', privilege, principal, mine: 'false', me: ME }))),
  ];
  return {
    ...STUDIO_STATE,
    history: [userBuild()],
    forwardedToken: 'person-tok',
    tokenKind: 'app',
    responses: { 'GET /api/2.0/permissions/apps/churn-desk': [{ access_control_list: [
      { user_name: BOB, all_permissions: [{ permission_level: 'CAN_USE' }] },
      { user_name: ME, all_permissions: [{ permission_level: 'IS_OWNER' }] }] }, 200] },
    workspace: ({ path }) => (path.includes('/scim/v2/Me') ? [{ userName: ME, displayName: 'Owner' }] : undefined),
    statements: {
      'system.information_schema.catalogs': () => ({ rows: rows() }),
      'GRANT ': (sql) => {
        const m = /^GRANT (USE CATALOG|USE SCHEMA|SELECT|READ METADATA) ON \w+ .+ TO `([^`]+)`$/.exec(sql);
        if (m && m[1] === 'SELECT' && m[2] === BOB) throw new Error(`[PERMISSION_DENIED] User does not have MANAGE on Table '${VIEW}'.`);
        if (m) (held[m[2]] = held[m[2]] || []).push(m[1]);
        return { rows: [] };
      },
    },
  };
};

test('REQ-082: the Build page access card shows exactly one primary action, Grant access, when the person can grant, with See the grant and Check again as the quiet choices', async () => {
  const ui = await openUi('implement', state());
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await expandBuild(page);
    const card = page.getByRole('region', { name: CARD });
    await card.waitFor({ timeout: 15000 });
    assert.equal(await card.locator('button[data-app-reads-primary]').count(), 1, 'one primary action on the card');
    assert.equal(await card.locator('[data-app-reads-primary]').getAttribute('data-app-reads-primary'), 'grant');
    assert.equal(await card.locator('[data-app-reads-choice="check"]').count(), 1);
    assert.equal(await card.locator('[data-app-reads-choice="copy"]').count(), 1);
    assert.equal(await card.getByRole('button', { name: 'Grant access with my permissions' }).count(), 1, 'Grant access is offered once');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
