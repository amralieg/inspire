// REQ-510 L2 (declutter after REQ-508): Home, Start, Generate data and Setup say less and show one main action each; the extras sit in
// a More menu (briefs/req510_spec.md sections 2.1-2.4). Measured at 1440x900 with screenFacts (req510Declutter.mjs).
// Fail-pre (a037bfdfb): Home 78 body words above the fold; Start 177 words, no primary action, View all and the all-runs panel inline,
// and a bare trash icon on every run row; Generate data 143 words; Setup paints the current step dot in the primary red, so the
// screen shows 2 primaries (Connect and Continue).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_SESSIONS } from './reviewFixtures.js';
import { describe, itemsOf, screenFacts, shownOutsideMenus } from './req510Declutter.mjs';

test.after(closeBrowser);

async function open(name, state = {}, opts = {}) {
  const ui = await openUi(name, state, '', opts);
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.locator('h1').first().waitFor({ timeout: 20000 });
  return ui;
}
const settle = (page) => page.waitForTimeout(1500);

test('DIAG510L2', async () => {
  const ui = await open('choose', { sessions: REVIEW_SESSIONS });
  const { page } = ui;
  try {
    await page.locator('[data-run="42"]').waitFor({ timeout: 20000 });
    await settle(page);
    const f = await screenFacts(page);
    assert.fail('DIAG510L2 ' + JSON.stringify(f.sample) + ' words=' + f.bodyWords);
  } finally { await ui.close(); }
});
