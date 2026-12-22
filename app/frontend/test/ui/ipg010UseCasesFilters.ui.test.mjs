// IPG-010 (REQ-444): the Use cases view has a filter row above the list and a filter rail on the left that holds the Domains tree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

// One check for both cases: the rail sits left of the list, and a filter control sits above the list.
const layoutOf = (page) => page.evaluate(() => {
  const rail = document.querySelector('[data-results-nav-body]');
  const list = document.querySelector('[aria-label="Use case list"]');
  const adv = [...document.querySelectorAll('button')].find((b) => /Advanced/.test(b.textContent || ''));
  if (!rail || !list || !adv) return { rail: !!rail, list: !!list, top: !!adv, left: false, above: false };
  const r = rail.getBoundingClientRect(); const l = list.getBoundingClientRect(); const a = adv.getBoundingClientRect();
  return { rail: true, list: true, top: true, left: r.right <= l.left + 1, above: a.bottom <= l.top + 1 };
});
const ok = (x) => x.rail && x.list && x.top && x.left && x.above;

test('IPG-010 must-fail: a page with a list but no rail and no filter row is caught', async () => {
  const ui = await openUi('results', REVIEW_STATE);
  try {
    await ui.page.setContent('<main><section aria-label="Use case list"><div data-use-case-row>x</div></section></main>');
    assert.equal(ok(await layoutOf(ui.page)), false);
  } finally { await ui.close(); }
});

test('IPG-010 must-keep: the real Use cases view has the left filter rail and a filter row above the list', async () => {
  const ui = await openUi('results', REVIEW_STATE);
  try {
    await ui.page.setViewportSize({ width: 1440, height: 900 });
    await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
    const x = await layoutOf(ui.page);
    assert.ok(ok(x), JSON.stringify(x));
    assert.ok(await ui.page.locator('[data-results-nav-body]').getByText(/Domain/i).first().isVisible());
  } finally { await ui.close(); }
});
