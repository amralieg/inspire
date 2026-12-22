// D-RFA-2A (Amr, PRESENT): Request access is always shown; when the API cannot send, the Databricks Request access form for the
// schema opens in a new tab; Copy SQL stays under Advanced. Must-keep runs the real dialog; must-fail runs the same check on a
// planted stand-in dialog (page.setContent) that breaks each part of the decision.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const STATE = { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } };
const PERSON = 'signed-in@example.com';
const STATEMENTS = [
  `GRANT USE CATALOG ON CATALOG \`main\` TO \`${PERSON}\``,
  `GRANT USE SCHEMA ON SCHEMA \`main\`.\`s\` TO \`${PERSON}\``,
  `GRANT SELECT ON SCHEMA \`main\`.\`s\` TO \`${PERSON}\``,
];
const FORM = { type: 'SCHEMA', full_name: 'main.s', url: 'https://workspace.example.com/explore/data/main/s' };
const FORM_URL = `${FORM.url}?activeTab=permissions`;
const TRACK_OPEN = () => { window.__opened = []; window.open = (url) => { window.__opened.push(String(url)); return { opener: null, close() {}, location: '' }; }; };

async function openDialog(overrides) {
  const ui = await openUi('launch', { ...STATE, checkPermissions: [{ statements: STATEMENTS, principal: PERSON, why: 'x' }], ...overrides });
  const { page } = ui;
  await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
  for (const t of ['main', 's', 'orders']) await page.locator(`button[title="${t}"]`).click();
  await idle(page);
  await until(async () => !(await page.getByRole('button', { name: 'Start run' }).isDisabled()), 'Start run opens');
  await page.getByRole('button', { name: 'Start run' }).click();
  await page.locator('[data-launch-run-unsaved]').click();
  const dialog = page.locator('[data-permission-dialog=""]');
  await dialog.waitFor({ timeout: 15000 });
  return { ui, page, dialog };
}

// The decision, read off any dialog: what a person sees and which tabs a click opens. Returns the list of broken parts.
async function brokenParts(page, dialog) {
  const broken = [];
  const request = dialog.getByRole('button', { name: 'Request access' });
  if (await request.count() !== 1) return ['Request access is not shown'];
  await page.evaluate(TRACK_OPEN);
  await request.click();
  const open = dialog.getByRole('button', { name: 'Open the Permissions page' });
  if (await open.count() !== 1) return ['no Open the Permissions page button after a refused send'];
  await open.click();
  const opened = await page.evaluate(() => window.__opened);
  if (JSON.stringify(opened) !== JSON.stringify([FORM_URL])) broken.push(`form not opened in one new tab: ${JSON.stringify(opened)}`);
  const adv = dialog.locator('details[data-permission-advanced=""]');
  if (await adv.count() !== 1) return [...broken, 'no Advanced section'];
  // the section opens by itself once the API offers nothing; what matters is that the SQL lives inside it
  if (await adv.getByText('GRANT SELECT ON SCHEMA').count() !== 1) broken.push('Copy SQL not under Advanced');
  return broken;
}

test('D-RFA-2A must-keep: the real dialog shows Request access, opens the form in a new tab when the API cannot send, SQL under Advanced', async () => {
  const { ui, page, dialog } = await openDialog({ accessCheck: { offered: false, destinations: [], reason: 'no destination', links: [FORM] } });
  try {
    await dialog.getByRole('button', { name: 'Request access' }).waitFor({ timeout: 15000 });
    assert.deepEqual(await brokenParts(page, dialog), []);
  } finally { await ui.close(); }
});

test('D-RFA-2A must-fail: stand-in dialogs that break each part of the decision are caught', async () => {
  const { ui, page } = await openDialog({ accessCheck: { offered: false, destinations: [], reason: 'no destination', links: [FORM] } });
  try {
    const stand = (html) => page.evaluate((h) => { document.body.innerHTML = `<div data-permission-dialog="">${h}</div>`; }, html);
    const advanced = '<details data-permission-advanced=""><summary>Advanced</summary><pre>GRANT SELECT ON SCHEMA main.s</pre></details>';
    const openBtn = `<button id="o">Open the Permissions page</button>`;
    const req = (go) => `<button id="r">Request access</button>${go}`;
    const wire = () => page.evaluate((url) => {
      document.getElementById('r')?.addEventListener('click', () => { document.getElementById('r').insertAdjacentHTML('afterend', '<button id="o">Open the Permissions page</button>'); document.getElementById('o').addEventListener('click', () => window.open(url, '_blank')); });
    }, FORM_URL);
    const dialog = page.locator('[data-permission-dialog=""]');
    // 1: no Request access button
    await stand(advanced);
    assert.deepEqual(await brokenParts(page, dialog), ['Request access is not shown']);
    // 2: Request access but the click never offers the form
    await stand(req('') + advanced);
    assert.deepEqual(await brokenParts(page, dialog), ['no Open the Permissions page button after a refused send']);
    // 3: SQL inline, not under Advanced
    await stand(req('') + '<pre>GRANT SELECT ON SCHEMA main.s</pre><details data-permission-advanced=""><summary>Advanced</summary></details>');
    await wire();
    assert.ok((await brokenParts(page, dialog)).includes('Copy SQL not under Advanced'));
    // 4: wired correctly passes (the check itself is not always red)
    await stand(req('') + advanced);
    await wire();
    assert.deepEqual(await brokenParts(page, dialog), []);
    void openBtn;
  } finally { await ui.close(); }
});
