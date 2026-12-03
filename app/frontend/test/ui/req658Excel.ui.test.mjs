// REQ-658 (Amr, 3 Dec: "make download as excel into the use cases tab"): the Use cases tab has one Download Excel button that saves inspire_use_cases.xlsx.
// Fail-pre (db39b5fe2): Overview no longer has the table, and the Use cases tab has no Download Excel control.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, toView } from './uiSupport.mjs';
import { openReview } from './req512Support.mjs';

test.after(closeBrowser);

test('REQ-658: the Use cases tab has a Download Excel button that downloads inspire_use_cases.xlsx', async () => {
  const { ui, page } = await openReview();
  try {
    await toView(page, 'Use cases');
    await page.getByRole('button', { name: /^More filters/ }).click();
    const button = page.getByRole('button', { name: /^Download Excel/ });
    assert.equal(await button.count(), 1, 'one Download Excel button on the Use cases tab');
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), button.click()]);
    assert.equal(download.suggestedFilename(), 'inspire_use_cases.xlsx');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
