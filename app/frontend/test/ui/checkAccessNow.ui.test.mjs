// REQ-828: after a Request Access went out, Check Access Now re-checks every requested table and shows granted / still waiting per table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const PERSON = 'signed-in@example.com';
const STATE = { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } };
const PERMISSION = {
  statements: [`GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${PERSON}\``, `GRANT SELECT ON TABLE \`main\`.\`s\`.\`items\` TO \`${PERSON}\``],
  principal: PERSON, why: 'Launch reads main.s.orders and main.s.items with your own access.',
};

test('REQ-828 Check Access Now re-checks every requested table and shows granted or still waiting for each', async () => {
  const ui = await openUi('launch', { ...STATE, checkPermissions: [PERMISSION], accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '' }, accessSend: { sent: true, destinations: ['owner@example.com'], reason: '' } });
  const { page } = ui;
  const asked = [];
  await page.route('**/api/access-request/check', async (route) => {
    const body = route.request().postDataJSON();
    if (!body.objects) return route.fallback();
    asked.push(body.objects.map((o) => o.full_name).sort());
    return route.fulfill({ json: { results: body.objects.map((o) => ({ full_name: o.full_name, readable: o.full_name.endsWith('orders') })) } });
  });
  await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await idle(page);
  await until(async () => !(await page.getByRole('button', { name: 'Start run' }).isDisabled()), 'Get Started opens');
  await page.getByRole('button', { name: 'Start run' }).click();
  await page.locator('[data-launch-run-unsaved]').click();
  const dialog = page.locator('[data-permission-dialog=""]');
  await dialog.waitFor({ timeout: 15000 });
  assert.equal(await dialog.getByRole('button', { name: 'Check Access Now' }).count(), 0, 'nothing requested yet: no button');
  await dialog.getByRole('button', { name: 'Request access' }).click();
  await dialog.getByRole('button', { name: 'Check Access Now' }).click();
  await dialog.locator('[data-check-access-row]').first().waitFor({ timeout: 15000 });
  assert.deepEqual(asked, [['main.s.items', 'main.s.orders']]);
  assert.equal(await dialog.locator('[data-check-access-row="main.s.orders"]').getAttribute('data-check-access-state'), 'granted');
  assert.equal(await dialog.locator('[data-check-access-row="main.s.items"]').getAttribute('data-check-access-state'), 'waiting');
});
