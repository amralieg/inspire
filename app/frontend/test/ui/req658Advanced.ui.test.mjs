// REQ-658 (Amr, 2 Dec): the rest of the filters sit under "Advanced", not "More filters".
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

test('Use cases: the filter fold is labelled Advanced', async () => {
  const ui = await openUi('results', REVIEW_STATE);
  try {
    await ui.page.setViewportSize({ width: 1440, height: 900 });
    await ui.page.locator('[data-use-case-no="N01-U01"]').waitFor({ timeout: 20000 });
    assert.equal(await ui.page.getByRole('button', { name: /^Advanced/ }).count(), 1, 'one Advanced button');
    assert.equal(await ui.page.getByRole('button', { name: /^More filters/ }).count(), 0, 'no More filters button');
  } finally {
    await ui.close();
  }
});
