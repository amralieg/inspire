import test from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built, HARNESS_USE_CASE } from './implementFixtures.js';
import { closeBuild, closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-752 the Build page header shows the Inspire score in a score box, no value box, and the actions below the name', async () => {
  const ui = await openUi('implement', { ...REVIEW_STATE, useCases: [HARNESS_USE_CASE], history: [built()] });
  try {
    await closeBuild(ui.page);
    const header = ui.page.locator('[data-use-case-meta]').locator('xpath=ancestor::div[.//h2][2]');
    await header.locator('[data-score-box]').first().waitFor({ timeout: 20000 });
    assert.equal(await header.locator('[data-score-box]').count(), 1, 'one score box');
    assert.match(await header.locator('[data-score-box]').innerText(), /7\.4/);
    assert.equal(await header.locator('[data-value-box]').count(), 0, 'no value box in the header');
    const name = await header.locator('h2').first().boundingBox();
    const actions = await header.locator('xpath=..').locator('button, a').first().boundingBox();
    assert.ok(actions.y >= name.y + name.height - 1, 'the actions sit below the name');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
