// REQ-752-c27 (Amr 26 Nov: "the vibe and unistall must be belwo the name, no value box", answer "Score box"): in the built use case header the
// Vibe and Uninstall buttons each sit below the name, the score box sits in the name row, there is no value box, and no More menu floats in the name row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built, HARNESS_USE_CASE } from './implementFixtures.js';
import { closeBuild, closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-752-c27: Vibe and Uninstall sit below the name, the score box is in the name row, no value box, no More in the name row', async () => {
  const ui = await openUi('implement', { ...REVIEW_STATE, useCases: [HARNESS_USE_CASE], history: [built()] });
  try {
    await closeBuild(ui.page);
    const header = ui.page.locator('header[data-pinned-name]');
    await header.locator('[data-score-box]').first().waitFor({ timeout: 20000 });
    const at = async (loc, what) => { assert.equal(await loc.count(), 1, `exactly one ${what}`); return loc.boundingBox(); };
    const name = await at(header.locator('h2'), 'name');
    const score = await at(header.locator('[data-score-box]'), 'score box');
    const vibe = await at(header.locator('[data-vibe-features]'), 'Vibe button');
    const uninstall = await at(header.getByRole('button', { name: /Uninstall this use case/ }), 'Uninstall button');
    assert.ok(vibe.y >= name.y + name.height - 1, 'Vibe sits below the name');
    assert.ok(uninstall.y >= name.y + name.height - 1, 'Uninstall sits below the name');
    assert.ok(score.y < vibe.y && score.x > name.x, 'the score box is in the name row');
    assert.equal(await header.locator('[data-value-box], [data-value-yearly]').count(), 0, 'no value box in the header');
    for (const more of await header.getByRole('button', { name: /^More/ }).all()) {
      assert.ok((await more.boundingBox()).y >= name.y + name.height - 1, 'a More menu is never in the name row');
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
