import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const STATE = { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } };
const PERSON = 'signed-in@example.com';
// REQ-408: the dialog asks for the schema, not the table.
const STATEMENTS = [
  `GRANT USE CATALOG ON CATALOG \`main\` TO \`${PERSON}\``,
  `GRANT USE SCHEMA ON SCHEMA \`main\`.\`s\` TO \`${PERSON}\``,
  `GRANT SELECT ON SCHEMA \`main\`.\`s\` TO \`${PERSON}\``,
];
const FORM = { type: 'SCHEMA', full_name: 'main.s', url: 'https://workspace.example.com/explore/data/main/s' };
const PERMISSION = { statements: STATEMENTS, principal: PERSON, why: 'Launch reads main.s.orders with your own access, and you cannot read it yet.' };
async function openDialog(overrides) {
  const ui = await openUi('launch', { ...STATE, checkPermissions: [PERMISSION], ...overrides });
  const { page } = ui;
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await idle(page);
  await until(async () => !(await page.getByRole('button', { name: 'Start run' }).isDisabled()), 'Get Started opens');
  await page.getByRole('button', { name: 'Start run' }).click();
  await page.locator('[data-launch-run-unsaved]').click();
  const dialog = page.locator('[data-permission-dialog=""]');
  await dialog.waitFor({ timeout: 15000 });
  return { ui, page, dialog };
}

const TRACK = () => { window.__opened = []; window.open = (url, target) => { window.__opened.push([String(url), target]); return { opener: null, close() {}, location: '' }; }; };

test('D-RFA-2A: with no way to send in the App, Open the Permissions page opens the Databricks request form for the schema in a new tab', async () => {
  const { page, dialog } = await openDialog({ accessCheck: { offered: false, destinations: [], reason: '', links: [FORM] } });
  const button = dialog.getByRole('button', { name: 'Request access' });
  await button.waitFor({ timeout: 15000 });
  await page.evaluate(TRACK);
  await button.click();
  await dialog.getByRole('button', { name: 'Open the Permissions page' }).click();
  assert.deepEqual(await page.evaluate(() => window.__opened), [[`${FORM.url}?activeTab=permissions`, '_blank']], 'the schema form opens in a new tab');
});

test('D-RFA-2A: when the App can send, Request access sends in the App and opens no tab', async () => {
  const { page, dialog } = await openDialog({ accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '', links: [FORM] }, accessSend: { sent: true, destinations: ['owner@example.com'], reason: '', links: [FORM] } });
  const button = dialog.getByRole('button', { name: 'Request access' });
  await button.waitFor({ timeout: 15000 });
  await page.evaluate(TRACK);
  await button.click();
  await dialog.getByText(/Request sent/).waitFor({ timeout: 15000 });
  assert.deepEqual(await page.evaluate(() => window.__opened), [], 'no tab opens when the App sent it');
  await dialog.locator('details[data-permission-advanced=""]').evaluate((el) => { el.open = true; });
  assert.equal(await dialog.getByRole('button', { name: 'Copy' }).count(), 1, 'Copy stays under Advanced');
});

test('D-RFA-2A: Request access is shown at once and Copy sits only inside the closed Advanced section', async () => {
  const { dialog } = await openDialog({ accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '', links: [FORM] } });
  await dialog.getByRole('button', { name: 'Request access' }).waitFor({ timeout: 15000 });
  const advanced = dialog.locator('details[data-permission-advanced=""]');
  assert.equal(await advanced.evaluate((el) => el.open), false, 'Advanced starts closed');
  assert.equal(await dialog.locator('button', { hasText: /^Copy$/ }).count(), 1, 'one Copy button');
  assert.equal(await advanced.locator('button', { hasText: /^Copy$/ }).count(), 1, 'Copy is inside Advanced');
  assert.equal(await dialog.locator('button', { hasText: /^Copy$/ }).isVisible(), false, 'Copy is hidden while Advanced is closed');
  assert.equal(await dialog.locator('details[data-permission-advanced=""] [data-request-access]').count(), 0, 'Request access is not under Advanced');
});
