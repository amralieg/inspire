// REQ-595a (Amr: "Allow customer sort by value"): below md the header row is hidden, so a phone user needs a labelled "Sort by" select
// that drives the same sort state as the headers. Fail-pre (ffd03fb1): no such control exists at 390 px.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { SCORES, TOTALS, openReview, order } from './req512Support.mjs';

test.after(closeBrowser);

test('C47-CUJ-C-F12 T-595a-phone: at 390 px a Sort by select reorders the list by value a year and score, and desktop has no extra control', async () => {
  const { ui, page, list } = await openReview({ width: 390, height: 844 });
  try {
    const sort = page.getByLabel('Sort by');
    assert.equal(await sort.count(), 1, 'one Sort by select on the phone');
    assert.ok(await sort.isVisible(), 'the Sort by select is visible at 390 px');
    const amount = (nos) => nos.map((n) => TOTALS.use_cases[n]?.amount ?? -Infinity);
    const high = amount(await order(list));
    assert.deepEqual(high, [...high].sort((a, b) => b - a), 'opens on value a year, highest first');
    await sort.selectOption('value:asc');
    await page.waitForTimeout(300);
    const low = (await order(list)).map((n) => TOTALS.use_cases[n]?.amount || Infinity);
    assert.deepEqual(low, [...low].sort((a, b) => a - b), 'value a year ascending, no value last');
    await sort.selectOption('score:desc');
    await page.waitForTimeout(300);
    const s = (await order(list)).map((n) => Number(SCORES[n]));
    assert.deepEqual(s, [...s].sort((a, b) => b - a), 'score highest first');
    assert.equal(await list.locator('[data-sort-head="score"]').getAttribute('aria-sort'), 'descending', 'the select drives the header sort state');
    await page.setViewportSize({ width: 1440, height: 900 });
    assert.equal(await sort.isVisible(), false, 'desktop keeps the headers only');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
