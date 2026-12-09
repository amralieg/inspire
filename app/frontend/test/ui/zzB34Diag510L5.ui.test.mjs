// REQ-510 L5 (declutter after REQ-508): the Review page keeps one main action and folds the rest into More menus and one
// "More filters" disclosure (briefs/req510_spec.md section 2.7). Fail-pre (a037bfdfb): Use cases shows 6 primaries (5 "Start Use Case
// MVP with Genie" on cards plus Open MVP) and 40 controls above the fold; Build next lists 3 rows each with its own Start button; the six
// advanced filters are always shown; every card shows Rename and Archive inline; Business shows 158 body words, Assets 78.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { describe, itemsOf, screenFacts, shownOutsideMenus } from './req510Declutter.mjs';

test.after(closeBrowser);

const ADVANCED_FILTERS = ['Technique', 'Kind', 'Quality', 'Databricks AI instruction', 'MVP', 'Value'];

async function openReview(view) {
  const ui = await openUi('results', REVIEW_STATE);
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.locator('[data-use-case-no="N01-U01"]').waitFor({ timeout: 20000 });
  if (view) await toView(ui.page, view);
  await ui.page.waitForTimeout(1500);
  return ui;
}

test('DIAG510L5', async () => {
  const ui = await openReview();
  try {
    const d = await ui.page.locator('[data-use-case-row]').evaluateAll((els) => els.map((r) => ({ no: r.getAttribute('data-use-case-no'), h: Math.round(r.getBoundingClientRect().height), txt: r.innerText.replace(/\s+/g, ' ').slice(0, 260), ctl: [...r.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"]')].map((c) => c.tagName + ':' + (c.getAttribute('aria-label') || c.getAttribute('data-value-box-state') || c.innerText || c.title || '').replace(/\s+/g, ' ').slice(0, 40)) })));
    assert.fail('DIAG510L5 ' + JSON.stringify(d));
  } finally { await ui.close(); }
});
