// c24_rc7demo (RC7-A-01, T-DEM-02): a demo session is read-only in Review. Archive, unarchive and rename are refused before they change
// state, with the one demo wording (readOnlyReason); nothing is stored. A non-demo session still archives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { closeReader, openReader } from './reviewRows.mjs';
import { ARCHIVE_STORAGE_KEY } from '../../src/lib/useCaseArchive.js';
import { readOnlyReason } from '../../src/lib/showcase.js';

test.after(closeBrowser);

const REASON = readOnlyReason(true);
const list = (page) => page.getByRole('region', { name: 'Use case list' });
const cardOf = (page, no) => page.locator(`[data-use-case-no="${no}"]`);
const shownNos = (page) => page.locator('[data-use-case-no]').evaluateAll((els) => els.map((el) => el.getAttribute('data-use-case-no')));
const stored = (page) => page.evaluate((k) => localStorage.getItem(k), ARCHIVE_STORAGE_KEY);

async function open(query) {
  const posted = [];
  const ui = await openUi('results', REVIEW_STATE, query, { init: async (page) => {
    await page.route('**/api/inspire/usecase-name', async (route) => { posted.push(route.request().postData()); await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' }); });
  } });
  await ui.page.setViewportSize({ width: 1280, height: 800 });
  await cardOf(ui.page, 'N01-U01').waitFor();
  await idle(ui.page);
  return { ui, posted };
}

test('demo session: the row archive icon is refused with the demo message, the row stays Active and nothing is stored', async () => {
  const { ui, posted } = await open('&showcase=acme');
  const { page } = ui;
  try {
    const before = await shownNos(page);
    await cardOf(page, 'N01-U01').locator('[data-row-archive]').click();
    await list(page).locator('..').locator('[data-demo-note]').filter({ hasText: REASON }).first().waitFor();
    assert.deepEqual(await shownNos(page), before, 'the row stays in the Active list');
    assert.equal(await stored(page), null, 'the archive key has no entry');
    await page.reload();
    await cardOf(page, 'N01-U01').waitFor();
    assert.ok((await shownNos(page)).includes('N01-U01'), 'still Active after reload');
    assert.equal(posted.length, 0);
  } finally { await ui.close(); }
});

test('demo session: the reader card archive button is refused the same way', async () => {
  const { ui } = await open('&showcase=acme');
  const { page } = ui;
  try {
    const before = await shownNos(page);
    const reader = await openReader(page, cardOf(page, 'N01-U01'));
    await reader.getByRole('button', { name: 'Archive use case' }).click();
    await page.locator('[data-demo-note]').filter({ hasText: REASON }).first().waitFor();
    if (await page.locator('[data-review-reader]').count()) await closeReader(page);
    assert.deepEqual(await shownNos(page), before);
    assert.equal(await stored(page), null);
  } finally { await ui.close(); }
});

test('demo session: rename is refused with the demo message and sends no write', async () => {
  const { ui, posted } = await open('&showcase=acme');
  const { page } = ui;
  try {
    const title = cardOf(page, 'N01-U01').locator('h3');
    const name = await title.innerText();
    await page.getByRole('button', { name: `Rename ${name}` }).click();
    const field = cardOf(page, 'N01-U01').getByRole('textbox', { name: `Use case name for ${name}` });
    await field.fill('Changed in the demo');
    await field.press('Enter');
    await cardOf(page, 'N01-U01').getByText(REASON).first().waitFor();
    assert.equal(posted.length, 0, 'no rename write was sent');
  } finally { await ui.close(); }
});

test('non-demo session: archive still moves the row to Archived (must-exclude)', async () => {
  const { ui } = await open('');
  const { page } = ui;
  try {
    await cardOf(page, 'N01-U01').locator('[data-row-archive]').click();
    await until(async () => !(await shownNos(page)).includes('N01-U01'));
    assert.match(await stored(page), /N01-U01/);
    assert.equal(await page.locator('[data-demo-note]').count(), 0);
  } finally { await ui.close(); }
});

test('demo session: the favorite star is refused with the demo message and stores nothing', async () => {
  const { ui } = await open('&showcase=acme');
  const { page } = ui;
  try {
    await cardOf(page, 'N01-U01').getByRole('button', { name: /favorites/ }).first().click();
    await page.locator('[data-demo-note]').filter({ hasText: REASON }).first().waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('inspire_favorites_fp')), null);
  } finally { await ui.close(); }
});

// REQ-560 (27 Nov): the demo opens the Generate docs wizard so a visitor sees how documents are made; Save stays refused by the read-only demo server
// (showcase.js refuses every write), so no file is stored. The wizard opening replaces the older "refused with the demo message, no dialog" rule.
test('demo session: Generate docs opens the wizard (REQ-560) and the page sends no document save on opening', async () => {
  const { ui } = await open('&showcase=acme');
  const { page } = ui;
  const saves = [];
  page.on('request', (r) => { if (r.method() !== 'GET' && /\/docs\/save/.test(r.url())) saves.push(r.url()); });
  try {
    await cardOf(page, 'N01-U02').getByRole('button', { name: /generate docs/i }).click();
    await page.getByRole('dialog', { name: /Generate documents/ }).waitFor();
    assert.deepEqual(saves, [], 'nothing is saved by opening the wizard');
  } finally { await ui.close(); }
});

test('demo session: no Calculate, Edit value or bulk calculate control is offered (must-exclude)', async () => {
  const { ui } = await open('&showcase=acme');
  const { page } = ui;
  try {
    assert.equal(await page.locator('[data-value-calculate], [data-value-edit]').count(), 0);
    assert.equal(await page.getByRole('button', { name: /^Calculate/ }).count(), 0);
  } finally { await ui.close(); }
});

// d27 (RC9-A-03): every write action in a demo session shows the demo wording on the click itself, and sends no write request.
test('demo session: clicking Rename, then Archive, each shows the read-only message and sends no write (RC9-A-03)', async () => {
  const { ui } = await open('&showcase=acme');
  const { page } = ui;
  const writes = [];
  page.on('request', (r) => { if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method())) writes.push(`${r.method()} ${r.url()}`); });
  const note = () => page.locator('[data-demo-note]').filter({ hasText: REASON });
  try {
    const name = await cardOf(page, 'N01-U01').locator('h3').innerText();
    await page.getByRole('button', { name: `Rename ${name}` }).click();
    await note().first().waitFor({ timeout: 3000 });
    assert.match(await note().first().innerText(), /read-only, so nothing here changes/, 'the refusal says in plain words that the demo is read-only and does nothing (T-DEM-02)');
    assert.deepEqual(writes, [], 'Rename sent no write');
    await page.reload();
    await cardOf(page, 'N01-U01').waitFor();
    await idle(page);
    assert.equal(await note().count(), 0, 'the reload cleared the message');
    await cardOf(page, 'N01-U01').locator('[data-row-archive]').click();
    await note().first().waitFor({ timeout: 3000 });
    assert.deepEqual(writes, [], 'Archive sent no write');
  } finally { await ui.close(); }
});

// d27 follow-up (RC9-A-03): the message is where the user is looking. The reader card covers the page, so a note placed in the page list is behind it.
test('demo session: Archive in the open reader shows the read-only message on top, inside the viewport (RC9-A-03)', async () => {
  const { ui } = await open('&showcase=acme');
  const { page } = ui;
  try {
    const reader = await openReader(page, cardOf(page, 'N01-U01'));
    await reader.getByRole('button', { name: 'Archive use case' }).click();
    const note = page.locator('[data-demo-note]').filter({ hasText: REASON }).first();
    await note.waitFor();
    const box = await note.boundingBox();
    const vp = page.viewportSize();
    assert.ok(box && box.y >= 0 && box.y + box.height <= vp.height && box.x >= 0 && box.x + box.width <= vp.width, `inside the viewport (${JSON.stringify(box)})`);
    assert.ok(await note.evaluate((el) => { const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return el.contains(top); }), 'nothing covers the note');
  } finally { await ui.close(); }
});

// The Generate docs wizard opens in the demo (REQ-560), but its final Generate button is refused with the demo wording and starts no save.
test('demo session: the wizard Generate button shows the read-only message and sends no docs save (RC9-A-03)', async () => {
  const { ui } = await open('&showcase=acme');
  const { page } = ui;
  const saves = [];
  page.on('request', (r) => { if (r.method() !== 'GET' && /\/docs\/save/.test(r.url())) saves.push(r.url()); });
  try {
    await cardOf(page, 'N01-U02').getByRole('button', { name: /generate docs/i }).click();
    const dialog = page.getByRole('dialog', { name: /Generate documents/ });
    await dialog.waitFor();
    for (let i = 0; i < 9 && (await dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page')) !== 'review'; i += 1) await dialog.getByRole('button', { name: /^Next/ }).click();
    await dialog.getByRole('button', { name: /^✦?\s*Generate \d+ files?$/ }).click();
    await page.locator('[data-demo-note]').filter({ hasText: REASON }).first().waitFor({ timeout: 3000 });
    await idle(page);
    assert.deepEqual(saves, [], 'no document save was sent');
  } finally { await ui.close(); }
});
