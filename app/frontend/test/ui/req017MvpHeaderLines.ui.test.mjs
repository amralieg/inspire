import test from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built, HARNESS_USE_CASE } from './implementFixtures.js';
import { closeBuild, closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-017 the use case header holds exactly one title, one question line and one meta line', async () => {
  const ui = await openUi('implement', { ...REVIEW_STATE, useCases: [HARNESS_USE_CASE], history: [built()] });
  try {
    await closeBuild(ui.page);
    const header = ui.page.locator('[data-pinned-name]');
    await header.locator('h2').first().waitFor({ timeout: 20000 });
    assert.equal(await header.locator('h2').count(), 1, 'one title');
    assert.equal(await header.locator('[data-use-case-meta]').count(), 1, 'one meta line');
    assert.equal(await header.locator('p:not([data-value-estimate])').count(), 1, 'the question is the only copy line besides the value-at-stake status');
    const question = header.locator('[data-use-case-question]');
    assert.equal(await question.count(), 1, 'one question');
    assert.equal((await question.innerText()).trim(), 'Predict churn for the business', 'the question is the use case statement');
    assert.ok('Predict churn for the business'.split(/\s+/).length <= 12, 'the question line is short');
    const meta = (await header.locator('[data-use-case-meta]').innerText()).trim();
    assert.ok(meta.split(/\s+/).length <= 12, `the meta line is short: ${meta}`);
    assert.equal(await header.locator('[data-use-case-meta]').evaluate((el) => el.getBoundingClientRect().height < 48), true, 'the meta line stays within two lines');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
