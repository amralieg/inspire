import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, built, HARNESS_USE_CASE } from './implementFixtures.js';
import { closeBrowser, openBuild } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-524: in the use case side panel the value tile is a filled red box and the score tile is not', async () => {
  const ui = await openBuild({ ...STUDIO_STATE, history: [built()], useCase: { ...HARNESS_USE_CASE, inspire_score: '7.78', value_score: '4.8', feasibility_score: '4.4' } });
  try {
    const { page } = ui;
    const opener = page.locator('[data-use-case-details]').first();
    await opener.focus();
    await opener.press('Enter');
    const drawer = page.locator('[data-use-case-drawer]');
    await drawer.waitFor();
    const seen = await page.evaluate(() => {
      const root = document.querySelector('[data-use-case-drawer]');
      const tiles = [...root.querySelectorAll('div[title]')].filter((d) => d.firstElementChild && d.childElementCount === 2);
      const tile = (label) => tiles.find((d) => d.firstElementChild.textContent.trim() === label);
      const bg = (el) => (el ? getComputedStyle(el).backgroundColor : null);
      return { txt: tile('Value')?.textContent, value: bg(tile('Value')), score: bg(tile('go/inspire score')), feasibility: bg(tile('Feasibility')) };
    });
    assert.ok(seen.value && seen.score, `both tiles render: ${JSON.stringify(seen)}`);
    assert.notEqual(seen.value, seen.score, `the value tile is filled, not the score tile: ${JSON.stringify(seen)}`);
    assert.equal(seen.score, seen.feasibility, `the score tile is plain like the others: ${JSON.stringify(seen)}`);
    const [r, g, b] = seen.value.match(/[\d.]+/g).map(Number);
    assert.ok(r > g && r > b, `the value fill is red: ${seen.value}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
