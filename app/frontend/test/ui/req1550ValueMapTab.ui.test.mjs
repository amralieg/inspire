// REQ-1544 / REQ-1550 / REQ-1551 in a real browser, on the Review page.
//  1544: the row, bulk and dialog labels say Strategy Docs.
//  1550: the Use cases, Overview (and Value Map) tabs sit on the run-name row, inside the run header.
//  1551: a Value Map tab shows the value map chart; Overview no longer shows it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const cards = (page) => page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
const open = async (extra = {}) => {
  const ui = await openUi('results', REVIEW_STATE, '', extra);
  await cards(ui.page).first().waitFor();
  return ui;
};

test('REQ-1544: the row button, the bulk button and the dialog say Strategy Docs, never Generate docs', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const row = cards(page).first();
    assert.equal(await row.getByRole('button', { name: /^(Update )?Strategy Docs$/ }).count(), 1, 'the row button is Strategy Docs');
    assert.equal(await page.getByRole('button', { name: /generate docs/i }).count(), 0, 'no button says Generate docs');
    await row.getByRole('checkbox').first().check();
    await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /^Strategy Docs for 1$/ }).click();
    await page.getByRole('dialog', { name: 'Strategy Docs' }).waitFor();
    assert.equal(await page.getByText(/generate docs|generate documents/i).count(), 0, 'no text says Generate docs');
  } finally { await ui.close(); }
});

test('REQ-1550: Use cases and Overview are in the run header, on the row of the run name', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const header = page.locator('[data-run-box]');
    const tabs = header.locator('nav[aria-label="Results sections"] [data-results-nav-item]');
    assert.deepEqual((await tabs.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim().replace(/ \d+$/, '')), ['Use cases', 'Overview', 'Value Map']);
    assert.equal(await page.locator('nav[aria-label="Results sections"]').count(), 1, 'one tab row, not a second one under the header');
    const name = await header.getByRole('heading', { level: 2 }).boundingBox();
    for (const label of ['Use cases', 'Overview']) {
      const b = await tabs.filter({ hasText: new RegExp(`^${label}`) }).boundingBox();
      assert.ok(b.y < name.y + name.height && b.y + b.height > name.y, `${label} is on the run name row (tab ${b.y}+${b.height}, name ${name.y}+${name.height})`);
      assert.ok(b.x > name.x + name.width - 1, `${label} is next to the run name, to its right`);
    }
  } finally { await ui.close(); }
});

test('REQ-1551: the Value Map tab shows the chart and Overview does not', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    await toView(page, 'Overview');
    await page.locator('[data-executive-summary]').waitFor();
    assert.equal(await page.locator('[data-value-map]').count(), 0, 'Overview has no value map');
    await toView(page, 'Value Map');
    await page.locator('[data-value-map]').waitFor();
    assert.equal(await page.locator('nav[aria-label="Results sections"] [data-results-nav-item="valuemap"]').getAttribute('aria-selected'), 'true');
    assert.equal(await page.locator('[data-executive-summary]').count(), 0, 'the Value Map tab is only the chart');
    assert.ok(new URL(page.url()).searchParams.get('view') === 'valuemap', 'the tab lives in the URL');
  } finally { await ui.close(); }
});
