// REQ-520 (decision): Amr chose "Caps everywhere": working pages cap at 1440 px, Home 1280 px, the Launch / Generate data / Setup forms 1040 px
// at every width. Proof by running the real App at 2560 px and measuring the span of every visible text or control leaf.
// must-keep: the real App stays inside each cap and is centred. must-fail: the same probe, after a planted stub strips every max-width
// cap from the page (done in the browser only, never in src), reports a span wider than the cap, so the probe can tell a cap from no cap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { mountReview } from './req512Support.mjs';

test.after(closeBrowser);

const KNOWN = { ...REVIEW_STATE, knownRuns: ['42', '41', '50', '51', '60', '61'] };
const W = 2560;
const CASES = [['Start', '#/start', 1440], ['Monitor', '#/monitor/42', 1440], ['Review', '#/review/42', 1440], ['Launch', '#/launch', 1040], ['Generate data', '#/generate-data', 1040]];

const span = (page) => page.evaluate(() => {
  const root = document.querySelector('main');
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && el.checkVisibility(); };
  const skip = (el) => !!el.closest('[role="dialog"], [role="menu"], [aria-hidden="true"], svg');
  const CTRL = 'input:not([type="hidden"]), select, textarea, button';
  const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const leaves = [...root.querySelectorAll('*')].filter((el) => shown(el) && !skip(el) && (el.matches(CTRL) || own(el)) && getComputedStyle(el).position !== 'fixed');
  // A list row or table may fill the column; only the outer span of all leaves is judged.
  const lefts = leaves.map((e) => e.getBoundingClientRect().left);
  const rights = leaves.map((e) => e.getBoundingClientRect().right);
  const vw = document.documentElement.clientWidth;
  return { leaves: leaves.length, width: Math.round(Math.max(...rights) - Math.min(...lefts)), left: Math.round(Math.min(...lefts)), right: Math.round(vw - Math.max(...rights)) };
});

const stripCaps = (page) => page.evaluate(() => {
  for (const el of document.querySelectorAll('*')) if (getComputedStyle(el).maxWidth !== 'none') el.style.setProperty('max-width', 'none', 'important');
});

for (const [name, hash, cap] of CASES) {
  const open = async () => {
    const ui = await openUi('app', KNOWN, hash, { mount: mountReview });
    await ui.page.setViewportSize({ width: W, height: 1440 });
    await ui.page.waitForFunction(() => (document.querySelector('main')?.getBoundingClientRect().height || 0) > 200, null, { timeout: 20000 });
    await ui.page.waitForTimeout(1200);
    return ui;
  };
  test(`REQ-520 decision keep: ${name} stays inside its ${cap}px cap inside the centred column at ${W}px`, async () => {
    const ui = await open();
    try {
      const s = await span(ui.page);
      assert.ok(s.leaves > 3, `${name}: ${s.leaves} leaves`);
      assert.ok(s.width <= cap + 2, `${name}: content spans ${s.width}px, cap ${cap}px`);
      const margin = (W - cap) / 2 - 2;
      assert.ok(s.left >= margin && s.right >= margin, `${name}: content leaves the centred column (${s.left}/${s.right}px margins, need ${margin}+)`);
    } finally { await ui.close(); }
  });
  test(`REQ-520 decision must-fail: ${name} with every max-width stripped (planted stub) spans past ${cap}px`, async () => {
    const ui = await open();
    try {
      await stripCaps(ui.page);
      await ui.page.waitForTimeout(300);
      const s = await span(ui.page);
      assert.ok(s.width > cap + 2, `probe cannot see a missing cap: ${name} spans ${s.width}px with no cap, cap ${cap}px`);
    } finally { await ui.close(); }
  });
}
