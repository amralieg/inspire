import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, toView, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { SCORED, mountReview } from './req512Support.mjs';

test.after(closeBrowser);

test('c141_req610: the Overview search also finds a use case by its shown score', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: SCORED }, '', { mount: mountReview });
  const { page } = ui;
  try {
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    await toView(page, 'Overview');
    await page.locator('[data-overview-table]').waitFor({ timeout: 10000 });
    const scores = await page.locator('[data-overview-row]').evaluateAll((rows) => rows.map((r) => r.children[3].textContent.trim()));
    const score = scores.find((s) => /^\d+\.\d$/.test(s));
    assert.ok(score, 'a scored row exists');
    await page.locator('[data-overview-search]').fill(score);
    const after = await page.locator('[data-overview-row]').evaluateAll((rows) => rows.map((r) => r.children[3].textContent.trim()));
    assert.ok(after.length >= 1 && after.includes(score), `search by ${score} keeps the row`);
  } finally {
    await ui.close?.();
  }
});
