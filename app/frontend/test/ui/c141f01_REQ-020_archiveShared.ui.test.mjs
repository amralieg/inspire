import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';
import { openReader, closeReader } from './reviewRows.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const shownNos = (page) => page.locator('[data-use-case-no]').evaluateAll((els) => els.map((el) => el.getAttribute('data-use-case-no')));
const view = (page, id) => page.locator(`[data-archive-view="${id}"]`);

test('REQ-020: an archive saved on the server shows on a fresh browser, and Archive and Unarchive write the server, not this browser only', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, archivedUseCases: { 42: ['N01-U01'] } });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('[data-use-case-row]').first().waitFor();
    await idle(page);
    await page.getByRole('button', { name: /^Advanced/ }).click();
    await until(async () => /1$/.test(await view(page, 'archived').innerText()));
    assert.equal((await shownNos(page)).includes('N01-U01'), false, 'the server-archived use case is not in Active');
    assert.equal(await page.evaluate(() => localStorage.getItem('inspire_archived_use_cases_v1')), null, 'nothing came from this browser');

    await view(page, 'archived').click();
    await until(async () => (await shownNos(page)).join() === 'N01-U01');
    await (await openReader(page, page.locator('[data-use-case-no="N01-U01"]'))).getByRole('button', { name: 'Unarchive use case' }).click();
    if (await page.locator('[data-review-reader]').count()) await closeReader(page);
    await until(() => (ui.made.state.archivedUseCases[42] || []).length === 0);
    await view(page, 'active').click();
    await until(async () => (await shownNos(page)).includes('N01-U01'));

    const other = (await shownNos(page)).find((no) => no !== 'N01-U01');
    await (await openReader(page, page.locator(`[data-use-case-no="${other}"]`))).getByRole('button', { name: 'Archive use case' }).click();
    if (await page.locator('[data-review-reader]').count()) await closeReader(page);
    await until(() => (ui.made.state.archivedUseCases[42] || []).includes(other));
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
