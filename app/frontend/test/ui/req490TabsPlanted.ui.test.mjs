// REQ-490: the Review page sections are tabs across the top, not side items. The live-layout proof is fx90ReviewTabs.ui.test.mjs;
// this file adds the planted must-fail for the geometry check and the must-keep on the real page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const tabsAbove = (page) => page.evaluate(() => {
  const tabs = [...document.querySelectorAll('[role=tablist] [role=tab]')];
  const content = document.querySelector('[aria-label="Use case list"]');
  if (!tabs.length || !content) return false;
  const c = content.getBoundingClientRect();
  const rects = tabs.map((t) => t.getBoundingClientRect());
  return rects.every((r) => r.bottom <= c.top + 1 && Math.abs(r.top - rects[0].top) < 2);
});

test('REQ-490 must-fail: tabs stacked in a left side column are caught', async () => {
  const ui = await openUi('results', {});
  try {
    await ui.page.setContent('<div style="display:flex"><div role="tablist"><div role="tab">Use cases</div><div role="tab">Overview</div></div><section aria-label="Use case list" style="height:200px">x</section></div>');
    assert.equal(await tabsAbove(ui.page), false);
  } finally { await ui.close(); }
});

test('REQ-490 must-keep: the real Review page has its tabs on one row above the list at 1280x800', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: REVIEW_SESSIONS }, '', { init: (p) => p.setViewportSize({ width: 1280, height: 800 }) });
  try {
    await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
    assert.equal(await tabsAbove(ui.page), true);
  } finally { await ui.close(); }
});
