// REQ-082: the read-access card shows ONE primary action that fits the person's rights: grant with their permissions when they can,
// else copy the grant SQL, else check again.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

const TABLE = 'main.pricing.items';
const UNREAD = { [TABLE]: ['GRANT SELECT ON TABLE `main`.`pricing`.`items` TO `sp-1`'] };
const OWNERS = { [TABLE]: 'data-eng' };
const GRANTS = ['GRANT SELECT ON TABLE `main`.`pricing`.`items` TO `sp-1`'];
const FOUND = { tables: [{ table: TABLE, owner: 'data-eng', grants: GRANTS, you_can_grant: true }], can_grant: true, you_can_grant: true, sql: GRANTS.map((g) => `${g};`).join('\n'), seen: 'a'.repeat(64) };
const CASES = [
  ['a person who can grant', FOUND, 'Grant access with my permissions', ['Grant access with my permissions', 'Copy the grant SQL', 'Check again']],
  ['a person who cannot grant', { ...FOUND, tables: [{ ...FOUND.tables[0], you_can_grant: false }], you_can_grant: false }, 'Copy the grant SQL', ['Copy the grant SQL', 'Check again']],
  ['an App with no SQL to copy and no right to grant', { ...FOUND, you_can_grant: false, sql: '' }, 'Check again', ['Check again']],
];

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

for (const [who, access, primary, labels] of CASES) {
  test(`REQ-082: for ${who} the access card has exactly one primary button, ${primary}`, async () => {
    const routes = { access: ({ json }) => json(200, access) };
    const { page, context } = await openApp(browser, served.base, appInfo({ unread: UNREAD, unread_owners: OWNERS }), { errors: { 'chart:pareto': `No access to ${TABLE}` }, routes, hash: '#/n01_u05/dashboard' });
    try {
      const card = page.locator('[data-permission-dialog] [data-access-actions]');
      await card.getByRole('button', { name: primary }).waitFor();
      const buttons = await card.locator('button').evaluateAll((bs) => bs.map((b) => ({ text: b.textContent.trim(), primary: b.classList.contains('btn--pri') })));
      assert.deepEqual(buttons.map((b) => b.text), labels);
      assert.deepEqual(buttons.filter((b) => b.primary).map((b) => b.text), [primary]);
    } finally {
      await context.close();
    }
  });
}
