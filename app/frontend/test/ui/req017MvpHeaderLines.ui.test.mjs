// REQ-017: the MVP (use case Build) pane header is one title and one meta line, plus at most one short copy line (the value at stake).
import test from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built, HARNESS_USE_CASE } from './implementFixtures.js';
import { closeBuild, closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-017 the use case header holds one title, one meta line and at most one short line of copy', async () => {
  const ui = await openUi('implement', { ...REVIEW_STATE, useCases: [HARNESS_USE_CASE], history: [built()] });
  try {
    await closeBuild(ui.page);
    const header = ui.page.locator('[data-pinned-name]');
    await header.locator('h2').first().waitFor({ timeout: 20000 });
    assert.equal(await header.locator('h2').count(), 1, 'one title');
    assert.equal(await header.locator('[data-use-case-meta]').count(), 1, 'one meta line');
    const copy = await header.locator('p').allInnerTexts();
    assert.ok(copy.length <= 1, `at most one copy line: ${copy.join(' | ')}`);
    for (const line of copy) assert.ok(line.trim().split(/\s+/).length <= 12, `the copy line is short: ${line}`);
    const meta = (await header.locator('[data-use-case-meta]').innerText()).trim();
    assert.ok(meta.split(/\s+/).length <= 12, `the meta line is short: ${meta}`);
    assert.equal(await header.locator('[data-use-case-meta]').evaluate((el) => el.getBoundingClientRect().height < 48), true, 'the meta line stays within two lines');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
