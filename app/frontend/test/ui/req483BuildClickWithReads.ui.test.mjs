// REQ-483: a source the App cannot read never stops the Build click. The warning shows once, Build stays on, and one click posts the submit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_IT, closeBrowser, openUi, toSummary } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const ME = { me: { userName: OWNER, displayName: 'Owner' } };

async function open(reads) {
  const ui = await openUi('wizard', ME);
  const { page } = ui;
  const submits = [];
  await page.route('**/api/inspire/implement/plan**', async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    await route.fulfill({ response, json: { ...json, summary: { ...json.summary, ...(reads ? { app_reads: reads } : {}) } } });
  });
  await page.route('**/api/inspire/implement/submit', (route) => {
    submits.push(route.request().postData());
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ mode: 'mvp', use_case_id: 'N01-U01', run_id: '991', warnings: [] }) });
  });
  await toSummary(page);
  return { ui, page, submits };
}

test('must-fail: a source owned by the signed-in user is unreadable: one warning, no "Send this to", Build enabled and one click submits', async () => {
  const reads = { tables: [{ table: 'main.s.orders', owner: OWNER }, { table: 'main.s.orders', owner: OWNER }], text: 'Inspire cannot share main.s.orders' };
  const { ui, page, submits } = await open(reads);
  try {
    await page.getByRole('note', { name: 'Data the new App cannot read' }).waitFor({ timeout: 15000 });
    assert.equal(await page.getByRole('note', { name: 'Data the new App cannot read' }).count(), 1, 'the warning shows once');
    assert.equal(await page.getByText(/Send this to/).count(), 0);
    assert.equal(await page.locator('[data-app-reads-blocking]').count(), 0);
    const build = page.getByRole('button', { name: BUILD_IT, exact: true });
    assert.equal(await build.isDisabled(), false);
    await build.click();
    await page.waitForTimeout(1500);
    assert.equal(submits.length, 1, 'one click posts one submit');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('must-keep: with nothing unreadable there is no warning and Build submits', async () => {
  const { ui, page, submits } = await open(null);
  try {
    await page.waitForFunction((label) => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === label && !b.disabled), BUILD_IT, { timeout: 30000 });
    assert.equal(await page.getByRole('note', { name: 'Data the new App cannot read' }).count(), 0);
    await page.getByRole('button', { name: BUILD_IT, exact: true }).click();
    await page.waitForTimeout(1500);
    assert.equal(submits.length, 1);
  } finally { await ui.close(); }
});
