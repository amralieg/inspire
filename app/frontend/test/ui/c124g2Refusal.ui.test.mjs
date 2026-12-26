// REQ-483 + REQ-041: when tables cannot be shared the Build step says so in one plain sentence, keeps Build on,
// and puts the GRANT text under Details with a copy button; the owner is "your data owner", never an email.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_IT, closeBrowser, openUi, toSummary } from './uiSupport.mjs';
import { splitTechnical } from '../../src/lib/plainText.js';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const GRANT = 'GRANT SELECT ON TABLE main.s.orders TO `the new App`';
const OWNER_EMAIL = ['someone', 'example.com'].join('@');
const TEXT = 'go/inspire cannot share main.s.orders (owned by your data owner) with the App this build makes, because go/inspire neither owns nor manages it. The build still runs.';

test('REQ-041: a refusal with GRANT and PERMISSION_DENIED text keeps one plain sentence and moves the SQL to details', () => {
  const raw = `PERMISSION_DENIED: User ${OWNER_EMAIL} does not have SELECT on table main.s.orders. Ask the owner to run ${GRANT}`;
  const { plain, details } = splitTechnical(raw);
  assert.doesNotMatch(plain, /GRANT|PERMISSION_DENIED/);
  assert.ok(details.join('\n').includes('GRANT SELECT'), 'the statement is kept under details');
});

test('REQ-483: unshareable tables: plain note, Build on, GRANT only under Details, copy button, owner is your data owner', async () => {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  await page.route('**/api/inspire/implement/plan**', async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    const reads = { tables: [{ table: 'main.s.orders', owner: OWNER_EMAIL, grants: [GRANT] }], text: TEXT };
    await route.fulfill({ response, json: { ...json, summary: { ...json.summary, app_reads: reads } } });
  });
  try {
    await toSummary(page);
    const note = page.locator('[data-app-reads-warning]');
    await note.waitFor({ timeout: 15000 });
    const shown = await note.locator('p').first().innerText();
    assert.match(shown, /your data owner/);
    assert.doesNotMatch(shown, /GRANT|PERMISSION_DENIED|@/);
    assert.equal(await note.locator('details[data-technical-details]').count(), 1);
    assert.equal(await note.locator('details[data-technical-details]').evaluate((d) => d.open), false);
    assert.ok((await note.locator('details pre').textContent()).includes(GRANT), 'the GRANT text is under Details');
    assert.equal(await note.getByRole('button', { name: 'Copy what to send' }).count(), 1);
    assert.equal(await page.getByRole('button', { name: BUILD_IT, exact: true }).isDisabled(), false, 'the build keeps running');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
