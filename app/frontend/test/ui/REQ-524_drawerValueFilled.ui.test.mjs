import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, built, HARNESS_USE_CASE } from './implementFixtures.js';
import { closeBrowser, openBuild } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-524: in the use case side panel the value tile is a filled red box, the score tile is not, and the saved value shows with its pill inside the box', async () => {
  const yearly = { verb: 'AVOID RISK', period: 'Per Year', calculated: true, total: { unit: 'USD', amount: 173000 } };
  const init = (page) => page.route('**/api/inspire/value/yearly**', (route) => route.fulfill({ json: { use_cases: { 'N01-U01': yearly } } }));
  const ui = await openBuild({ ...STUDIO_STATE, history: [built()], useCase: { ...HARNESS_USE_CASE, inspire_score: '7.78', value_score: '4.8', feasibility_score: '4.4' } }, { init });
  try {
    const { page } = ui;
    const opener = page.locator('[data-use-case-details]').first();
    await opener.focus();
    await opener.press('Enter');
    const drawer = page.locator('[data-use-case-drawer]');
    await drawer.waitFor();
    await drawer.locator('[data-value-box]').first().waitFor({ timeout: 8000 });
    const seen = await page.evaluate(() => {
      const root = document.querySelector('[data-use-case-drawer]');
      const tiles = [...root.querySelectorAll('div[title]')].filter((d) => d.firstElementChild && d.childElementCount === 2);
      const tile = (label) => tiles.find((d) => d.firstElementChild.textContent.trim() === label);
      const box = root.querySelector('[data-value-box]');
      const tag = box.querySelector('[data-value-tag]');
      const b = box.getBoundingClientRect();
      const t = tag.getBoundingClientRect();
      const inside = t.top > b.top + 2 && t.bottom < b.bottom - 2 && t.left >= b.left && t.right <= b.right;
      const bg = (el) => (el ? getComputedStyle(el).backgroundColor : null);
      return { txt: tile('Value')?.textContent, value: bg(tile('Value')), score: bg(tile('go/inspire score')), feasibility: bg(tile('Feasibility')), boxBg: bg(box), tag: tag.textContent, inside };
    });
    assert.ok(seen.value && seen.score, `both tiles render: ${JSON.stringify(seen)}`);
    assert.notEqual(seen.value, seen.score, `the value tile is filled, not the score tile: ${JSON.stringify(seen)}`);
    assert.equal(seen.score, seen.feasibility, `the score tile is plain like the others: ${JSON.stringify(seen)}`);
    const [r, g, b] = seen.value.match(/[\d.]+/g).map(Number);
    assert.ok(r > g && r > b, `the value fill is red: ${seen.value}`);
    assert.equal(seen.inside, true, `the status pill sits inside the value box, off its border: ${JSON.stringify(seen)}`);
    assert.match(seen.tag, /REVIEWED/);
    const [br, bgc, bb] = seen.boxBg.match(/[\d.]+/g).map(Number);
    assert.ok(br > bgc && br > bb, `the value box is filled red: ${seen.boxBg}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
