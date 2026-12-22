// REQ-752-c27 (Amr: "no value box" + "Score box (Recommended)"): the built use case header shows the Inspire score in a score box, never a value box.
// Rendered check on the real Implement page. Must-keep: one [data-score-box] showing the score, no [data-value-box], in header[data-pinned-name].
// Must-fail: the same probe rejects a header with no score (real page, use case without a score) and a header with a value box planted into the DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { HARNESS_USE_CASE, STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

const probe = (page) => page.evaluate(() => {
  const header = document.querySelector('header[data-pinned-name]');
  return {
    scoreBoxes: header.querySelectorAll('[data-score-box]').length,
    scoreText: header.querySelector('[data-score-box] [data-stat-value]')?.textContent ?? null,
    valueBoxes: header.querySelectorAll('[data-value-box]').length,
  };
});
const holds = (f, score) => f.scoreBoxes === 1 && !!f.scoreText && f.scoreText.includes(score) && f.valueBoxes === 0;

const open = async (useCase) => {
  const ui = await openUi('implement', { ...STUDIO_STATE, useCase });
  await ui.page.locator('header[data-pinned-name] [data-vibe-features]').waitFor({ timeout: 20000 });
  return ui;
};

test('REQ-752-c27 must-keep: the rendered built header has one score box with the score and no value box', async () => {
  const ui = await open({ ...HARNESS_USE_CASE, inspire_score: '8.9' });
  try {
    const f = await probe(ui.page);
    assert.ok(holds(f, '8.9'), JSON.stringify(f));
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-752-c27 must-fail: a header whose use case has no score has no score box, and a planted value box is caught', async () => {
  const noScore = await open({ ...HARNESS_USE_CASE, inspire_score: undefined });
  try {
    const f = await probe(noScore.page);
    assert.equal(f.scoreBoxes, 0, 'no score, no score box');
    assert.equal(holds(f, '8.9'), false);
  } finally { await noScore.close(); }
  const planted = await open({ ...HARNESS_USE_CASE, inspire_score: '8.9' });
  try {
    await planted.page.evaluate(() => document.querySelector('header[data-pinned-name]').insertAdjacentHTML('beforeend', '<div data-value-box=""></div>'));
    const f = await probe(planted.page);
    assert.equal(f.valueBoxes, 1);
    assert.equal(holds(f, '8.9'), false, 'a value box in the header is rejected');
  } finally { await planted.close(); }
});
