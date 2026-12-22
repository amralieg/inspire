import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

test('REQ-659: the Review Overview discovery cost is a button that opens the hours behind it', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: { ...REVIEW_STATE.results, run_status: 'success' } });
  try {
    const { page } = ui;
    await toView(page, 'Overview');
    const box = page.locator('[data-consultant-saved]').first();
    await box.waitFor({ timeout: 20000 });
    const open = box.locator('button[data-consultant-open]');
    assert.equal(await open.count(), 1, 'the figure is a button');
    assert.equal(await open.getAttribute('aria-expanded'), 'false');
    await open.click();
    assert.equal(await open.getAttribute('aria-expanded'), 'true');
    assert.ok(await box.locator('input').count() > 0, 'the hours open under the figure');
  } finally { await ui.close(); }
});
