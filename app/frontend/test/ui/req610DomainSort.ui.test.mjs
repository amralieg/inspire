// REQ-610 D (Amr: the Overview list columns ID, domain, use case, avg score, value are all sortable): the Domain header is a sort button.
// Must-fail before: no [data-sort-head="domain"] exists. Must-keep: first click ascending by domain, second descending; other headers stay unsorted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openReview } from './req512Support.mjs';

test.after(closeBrowser);

test('REQ-610 D: the Domain header sorts the rows by domain, ascending then descending', async () => {
  const { ui, list } = await openReview();
  try {
    const head = list.locator('[data-sort-head="domain"]').first();
    assert.equal(await head.count(), 1, 'Domain header is on the page');
    const domains = () => list.locator('[data-use-case-row]').evaluateAll((els) => els.map((e) => (e.querySelector('[data-row-domain]')?.textContent || '').trim().toLowerCase()));
    await head.click();
    await list.page().waitForTimeout(300);
    assert.equal(await head.getAttribute('aria-sort'), 'ascending');
    const up = await domains();
    assert.deepEqual(up, [...up].sort((a, b) => a.localeCompare(b)), 'domains ascending');
    await head.click();
    await list.page().waitForTimeout(300);
    assert.equal(await head.getAttribute('aria-sort'), 'descending');
    const down = await domains();
    assert.deepEqual(down, [...down].sort((a, b) => b.localeCompare(a)), 'domains descending');
    assert.equal(await list.locator('[data-sort-head="value"]').first().getAttribute('aria-sort'), 'none', 'only one header is sorted');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
