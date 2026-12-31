// REQ-311 + REQ-406: the Permission Required dialog always shows Request access. An offered send goes out as the person; any other outcome
// (no destination, a refused send) opens the Databricks request form for the object in a new tab, with one plain line, never a raw error.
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
// REQ-313: the one instruction line sits under Advanced (REQ-300: exactly one instruction line).
const SENT_TAIL = 'through Databricks. You get an email when it is granted. Then click Try again.';
const COPY_LINE = 'Copy the text below and pass it on to your Databricks admin.';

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

test('when a destination is set, Request access sends the grants and says where the request went', async () => {
  const { ui, page, dialog } = await openDialog({
    accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '' },
    accessSend: { sent: true, destinations: ['owner@example.com'], reason: '' },
  });
  const button = dialog.getByRole('button', { name: 'Request access' });
  await button.waitFor({ timeout: 15000 });
  await idle(page);
  assert.equal(await dialog.locator('details[data-permission-advanced=""]').evaluate((el) => el.open), false, 'a destination: the SQL stays under the closed Advanced section');
  await button.click();
  const result = dialog.locator('[data-access-request-result=""]');
  await result.waitFor({ timeout: 15000 });
  assert.equal((await result.textContent()).trim(), `Request sent to owner@example.com ${SENT_TAIL}`);
  assert.deepEqual(ui.made.state.accessSent, STATEMENTS, 'the dialog sends its own grants');
  await dialog.locator('details[data-permission-advanced=""]').evaluate((el) => { el.open = true; });
  assert.equal(await dialog.getByRole('button', { name: 'Copy' }).count(), 1, 'the copy text stays under Advanced, beside the request');
  assert.ok(page);
});

test('when a destination is set, Request access sends the grants and says where the request went', async () => {
  const { ui, page, dialog } = await openDialog({
    accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '', links: [FORM] },
    accessSend: { sent: true, destinations: ['owner@example.com'], reason: '', links: [FORM] },
  });
  const button = dialog.getByRole('button', { name: 'Request access' });
  await button.waitFor({ timeout: 15000 });
  await idle(page);
  assert.equal(await dialog.locator('details[data-permission-advanced=""]').evaluate((el) => el.open), false, 'a destination: the SQL stays under the closed Advanced section');
  await button.click();
  const result = dialog.locator('[data-access-request-result=""]');
  await result.waitFor({ timeout: 15000 });
  assert.equal((await result.textContent()).trim(), `Request sent to owner@example.com ${SENT_TAIL}`);
  assert.deepEqual(ui.made.state.accessSent, STATEMENTS, 'the dialog sends its own grants');
  await dialog.locator('details[data-permission-advanced=""]').evaluate((el) => { el.open = true; });
  assert.equal(await dialog.getByRole('button', { name: 'Copy' }).count(), 1, 'the copy text stays under Advanced, beside the request');
  assert.ok(page);
});

const TRACK_OPEN = () => { window.__opened = []; window.open = (url) => { window.__opened.push(String(url)); return { opener: null, close() {}, location: '' }; }; };
const PERMS_URL = `${FORM.url}?activeTab=permissions`;

// c36 (REQ-795, 797): no destination or a refused send: nothing opens until "Open the Permissions page" is clicked; the 4 steps stay on the dialog.
for (const [name, overrides] of [
  ['no destination', { accessCheck: { offered: false, destinations: [], reason: 'no one has set up where access requests for these go yet', links: [FORM] } }],
  ['a refused send', { accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '', links: [FORM] },
    accessSend: { sent: false, destinations: [], reason: 'PERMISSION_DENIED: you cannot request this securable', links: [FORM] } }],
]) {
  test(`c36: ${name} shows the 4 steps, opens no tab until "Open the Permissions page" is clicked, and keeps Try again`, async () => {
    const { page, dialog } = await openDialog(overrides);
    const button = dialog.getByRole('button', { name: 'Request access' });
    await button.waitFor({ timeout: 15000 });
    await page.evaluate(TRACK_OPEN);
    await button.click();
    const steps = dialog.locator('[data-permission-steps-list=""] li');
    await steps.first().waitFor({ timeout: 15000 });
    assert.equal(await steps.count(), 4);
    const said = await dialog.locator('[data-permission-steps-list=""]').innerText();
    assert.match(said, /Open the Permissions page/);
    assert.match(said, /Request permission/);
    assert.match(said, /SELECT/);
    assert.match(said, /Try again/);
    assert.deepEqual(await page.evaluate(() => window.__opened), [], 'no tab opens before the click, not even about:blank');
    assert.doesNotMatch(await dialog.innerText(), /PERMISSION_DENIED/, 'no raw error on the dialog');
    assert.equal(await dialog.getByRole('button', { name: 'Try again' }).count(), 1, 'Try again sits in the footer');
    await dialog.getByRole('button', { name: 'Open the Permissions page' }).click();
    assert.deepEqual(await page.evaluate(() => window.__opened), [PERMS_URL], 'one tab, on the Permissions tab');
    assert.equal(await steps.count(), 4, 'the steps stay on screen');
    assert.equal(await page.locator('[data-permission-dialog=""]').count(), 1, 'the dialog stays open');
  });
}

// c36 (REQ-795, 796): a sent request says so, and the footer shows Request access and Try again side by side.
test('c36: after a sent request the footer shows Request access and Try again side by side, and Try again re-runs the check', async () => {
  const { page, dialog } = await openDialog({
    accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '', links: [FORM] },
    accessSend: { sent: true, destinations: ['owner@example.com'], reason: '', links: [FORM] },
  });
  const requested = [];
  page.on('request', (r) => { if (r.method() === 'POST') requested.push(new URL(r.url()).pathname); });
  await dialog.getByRole('button', { name: 'Request access' }).click();
  const result = dialog.locator('[data-access-request-result=""]');
  await result.waitFor({ timeout: 15000 });
  assert.equal((await result.textContent()).trim(), 'Request sent to owner@example.com through Databricks. You get an email when it is granted. Then click Try again.');
  const ask = await dialog.getByRole('button', { name: 'Request access' }).boundingBox();
  const again = await dialog.getByRole('button', { name: 'Try again' }).boundingBox();
  assert.ok(Math.abs(ask.y - again.y) < 4 && again.x > ask.x, 'Try again is next to Request access');
  const before = requested.length;
  await dialog.getByRole('button', { name: 'Try again' }).click();
  await until(async () => requested.length > before, 'Try again re-runs a check');
});

// c36 (Amr: "the try again is at the row level in the listed catalog/schema/tables"): each listed row has its own Try again that re-checks only it.
test('c36: each listed row has its own Try again, which re-checks just that object', async () => {
  const other = { type: 'TABLE', full_name: 'main.s.orders', url: 'https://workspace.example.com/explore/data/main/s/orders' };
  const withTable = { ...PERMISSION, statements: [...STATEMENTS, `GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${PERSON}\``] };
  const { page, dialog } = await openDialog({ checkPermissions: [withTable], accessCheck: { offered: false, destinations: [], reason: '', links: [FORM, other] } });
  const row = dialog.locator('[data-request-row=""]').first();
  await row.waitFor({ timeout: 15000 });
  const bodies = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/access-request/check')) bodies.push(r.postDataJSON()); });
  await row.getByRole('button', { name: 'Try again' }).click();
  await until(async () => bodies.length === 1, 'the row re-checks');
  // c36 (review of 11efd99c6): the row re-checks read access for only that object; it never re-sends the request.
  assert.deepEqual(bodies[0], { objects: [{ type: 'TABLE', full_name: 'main.s.orders' }] }, 'only that object is asked');
});

// c36 (C36-W11-03): the check answer lists no link (the catalog is one the person cannot list), the send is refused with the links, and the
// footer Try again still asks about the dialog's own catalog: never an empty objects list (the backend answers 400 to that).
test('c36: footer Try again posts the asked catalog even when the check answer had no links, and says it can be read now', async () => {
  const catalog = { ...PERMISSION, statements: [`GRANT USE CATALOG ON CATALOG \`main\` TO \`${PERSON}\``, `GRANT SELECT ON CATALOG \`main\` TO \`${PERSON}\``] };
  const { page, dialog } = await openDialog({ checkPermissions: [catalog],
    accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '', links: [], results: [{ type: 'CATALOG', full_name: 'main', readable: true }] },
    accessSend: { sent: false, destinations: [], reason: 'PERMISSION_DENIED', links: [{ type: 'CATALOG', full_name: 'main', url: 'https://workspace.example.com/explore/data/main' }] } });
  await dialog.getByRole('button', { name: 'Request access' }).click();
  await dialog.getByRole('button', { name: 'Open the Permissions page' }).waitFor({ timeout: 15000 });
  const bodies = [];
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/access-request/check')) bodies.push(r.postDataJSON()); });
  await dialog.getByRole('button', { name: 'Try again' }).last().click();
  await until(async () => bodies.length === 1, 'the footer re-checks');
  assert.deepEqual(bodies[0], { objects: [{ type: 'CATALOG', full_name: 'main' }] }, 'the asked catalog, never an empty list');
  await dialog.getByText('You can read main now.').waitFor({ timeout: 15000 });
});

// c36 (review of 11efd99c6): Try again (footer and row) only re-checks whether the person can read now: one check call, no send call.
// A granted object says "You can read <name> now".
test('c36: Try again in the dialog sends no request; it re-checks once and a granted row says it can be read now', async () => {
  const other = { type: 'TABLE', full_name: 'main.s.orders', url: 'https://workspace.example.com/explore/data/main/s/orders' };
  const withTable = { ...PERMISSION, statements: [...STATEMENTS, `GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${PERSON}\``] };
  const { page, dialog } = await openDialog({ checkPermissions: [withTable],
    accessCheck: { offered: false, destinations: [], reason: '', links: [FORM, other], results: [{ type: 'TABLE', full_name: 'main.s.orders', readable: true }] } });
  const row = dialog.locator('[data-request-row=""]').first();
  await row.waitFor({ timeout: 15000 });
  const posts = [];
  page.on('request', (r) => { if (r.method() === 'POST') posts.push(new URL(r.url()).pathname); });
  const count = (path) => posts.filter((p) => p === path).length;
  await dialog.getByRole('button', { name: 'Try again' }).last().click();
  await until(async () => count('/api/access-request/check') === 1, 'the footer re-checks once');
  await row.getByText('You can read main.s.orders now').waitFor({ timeout: 15000 });
  assert.equal(count('/api/access-request'), 0, 'the footer Try again sends no request');
  assert.equal(await row.getByRole('button', { name: 'Try again' }).count(), 0, 'a readable row needs no Try again');
});

test('REQ-406: several securables open the first and list the rest as plain links', async () => {
  const other = { type: 'TABLE', full_name: 'main.s.orders', url: 'https://workspace.example.com/explore/data/main/s/orders' };
  // c23: the dialog lists only securables its own statements name, so this dialog also asks for the table.
  const withTable = { ...PERMISSION, statements: [...STATEMENTS, `GRANT SELECT ON TABLE \`main\`.\`s\`.\`orders\` TO \`${PERSON}\``] };
  const { dialog } = await openDialog({ checkPermissions: [withTable], accessCheck: { offered: false, destinations: [], reason: '', links: [FORM, other] } });
  await dialog.getByRole('button', { name: 'Request access' }).waitFor({ timeout: 15000 });
  const links = dialog.locator('[data-request-links=""] a');
  // the button shows from the asked statements; the list of other securables follows the access check answer, so wait for it under load
  await links.first().waitFor({ timeout: 15000 });
  assert.deepEqual(await links.evaluateAll((els) => els.map((el) => el.getAttribute('href'))), [`${other.url}?activeTab=permissions`]);
});

// REQ-406: a blocked tab is not "Opened": the dialog gives the form link to open instead.
test('REQ-406: when the browser blocks the tab, the form link is on the dialog with the Permissions tab', async () => {
  const { page, dialog } = await openDialog({ accessCheck: { offered: false, destinations: [], reason: '', links: [FORM] } });
  await dialog.getByRole('button', { name: 'Request access' }).waitFor({ timeout: 15000 });
  await page.evaluate(() => { window.open = () => null; });
  await dialog.getByRole('button', { name: 'Request access' }).click();
  await dialog.getByRole('button', { name: 'Open the Permissions page' }).click();
  assert.equal(await dialog.locator('[data-request-form-link=""]').getAttribute('href'), PERMS_URL);
});

test('REQ-795: Request access calls the access-request API and opens no Databricks page', async () => {
  const { page, dialog } = await openDialog({
    accessCheck: { offered: true, destinations: ['owner@example.com'], reason: '', links: [FORM] },
    accessSend: { sent: true, destinations: ['owner@example.com'], reason: '', links: [FORM] },
  });
  await page.evaluate(TRACK_OPEN);
  const posted = [];
  page.on('request', (r) => { if (r.method() === 'POST') posted.push(new URL(r.url()).pathname); });
  const popups = [];
  page.context().on('page', (p) => popups.push(p.url()));
  await dialog.getByRole('button', { name: 'Request access' }).click();
  await dialog.locator('[data-access-request-result=""]').waitFor({ timeout: 15000 });
  assert.ok(posted.includes('/api/access-request'), `the click posts the request to the API: ${posted}`);
  assert.deepEqual(await page.evaluate(() => window.__opened), [], 'the click opens no Databricks page');
  assert.deepEqual(popups, [], 'no new tab appeared');
});
