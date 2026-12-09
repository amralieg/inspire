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

// REQ-828 (c52 b44): a send where only one leg went (the person's, not the App's) is still a sent request: the grid row says so and Check Access Now shows.
test('REQ-828 a grid Request that reached the owner for one leg only shows Request sent and Check Access Now', async () => {
  const mount = (app) => {
    app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'locked', readable: false, inspire_readable: false }], truncated: false }));
    app.post('/api/access-request', (req, res) => res.json({ sent: true, destinations: ['owner@example.com'], reason: '', links: [], results: req.body.objects.flatMap((o) => [
      { type: o.type, full_name: o.full_name, for: 'person', sent: true, destinations: ['owner@example.com'], reason: '' },
      { type: o.type, full_name: o.full_name, for: 'inspire', sent: false, destinations: [], reason: '' }]) }));
  };
  const ui = await openUi('wizStep', {}, '&step=find', { mount, init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { catalogs: [] }; }) });
  try {
    const step = ui.page.locator('[data-wiz-step="find"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    await step.getByRole('button', { name: /Request Access/ }).click();
    await step.locator('tr[data-grid-row="locked"]').getByText('Request sent').waitFor({ timeout: 15000 });
    await step.locator('[data-check-access-now] button').first().waitFor({ state: 'visible', timeout: 15000 });
  } finally { await ui.close(); }
});
