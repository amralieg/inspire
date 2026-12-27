// REQ-142 (Amr, 13 Nov): steps run one after the other in folding sections; the first section starts unfolded; Next folds the one it ends and unfolds the next; 10 steps or fewer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPING_PROFILE as PROFILE } from './implementFixtures.js';
import { closeBrowser, openUi, nextUntil } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-142: a step opens with its first section unfolded, and each Next folds that section and unfolds the following one', async () => {
  const ui = await openUi('wizard', { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } }, '', {
    init: (p) => p.route('**/api/grouping/profile', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PROFILE) })),
  });
  const { page } = ui;
  page.on('response', (r) => { if (r.status() === 503) ui.pageErrors.push('DBG503 ' + r.url() + ' ' + (r.request().headers()['x-inspire-ui'] ?? 'noheader')); });
  try {
    const folded = () => page.evaluate(() => [...document.querySelectorAll('[data-fold-line]')].map((e) => e.dataset.foldLine));
    const steps = await page.locator('[data-wizard-header] ol li').count();
    assert.ok(steps <= 10, `at most 10 steps: ${steps}`);
    await nextUntil(page, 'First run');
    assert.deepEqual(await folded(), ['Keep it fresh', 'Schedule'], 'the first section is the unfolded one');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.waitForFunction(() => document.querySelector('[data-fold-line="First run"]'));
    assert.deepEqual(await folded(), ['First run', 'Schedule'], 'Next folded the first section and unfolded the next');
    await page.getByRole('button', { name: 'Next' }).click();
    await page.waitForFunction(() => document.querySelector('[data-fold-line="Keep it fresh"]'));
    assert.deepEqual(await folded(), ['First run', 'Keep it fresh'], 'Next folded that one and unfolded the last');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
