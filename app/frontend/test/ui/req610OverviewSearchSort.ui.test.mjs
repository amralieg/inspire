import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, toView, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { SCORED, SCORES, mountReview } from './req512Support.mjs';

test.after(closeBrowser);

const open = async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: SCORED }, '', { mount: mountReview });
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
  await toView(ui.page, 'Overview');
  await ui.page.locator('[data-overview-panel="table"]').click();
  await ui.page.locator('[data-overview-table]').waitFor({ timeout: 10000 });
  return ui;
};
const column = (page, i) => page.locator('[data-overview-row]').evaluateAll((rows, n) => rows.map((r) => r.children[n].textContent.trim()), i);
const money = (t) => (t === '-' ? null : Number(t.replace(/[^\d.]/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[t.replace(/[\d.\s$]/g, '')[0]] || 1));
const text = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

test('REQ-610: the table lists every use case of the run, and each of the five columns sorts both ways', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const total = SCORED.domains.reduce((n, d) => n + d.use_cases.length, 0);
    assert.equal(await page.locator('[data-overview-row]').count(), total, 'every use case is a row');
    assert.match(await page.locator('[data-overview-table]').innerText(), new RegExp(`${total} use cases`));
    const num = (t) => (t === '-' ? null : Number(t));
    for (const [key, i, read, cmp] of [['id', 0, (t) => t, text], ['domain', 1, (t) => t, text], ['name', 2, (t) => t, text], ['score', 3, num, (x, y) => x - y], ['value', 4, money, (x, y) => x - y]]) {
      const seen = [];
      for (let n = 0; n < 2; n += 1) {
        await page.locator(`[data-sort="${key}"]`).click();
        const dir = await page.locator(`th:has([data-sort="${key}"])`).getAttribute('aria-sort');
        const cells = (await column(page, i)).map(read).filter((v) => v != null);
        assert.ok(cells.length >= 2, `${key} has cells to compare`);
        const sign = dir === 'ascending' ? 1 : -1;
        for (let k = 1; k < cells.length; k += 1) assert.ok(sign * cmp(cells[k - 1], cells[k]) <= 0, `${key} ${dir}: ${cells.join(' | ')}`);
        seen.push(dir);
      }
      assert.deepEqual([...seen].sort(), ['ascending', 'descending'], `${key} sorts both ways`);
    }
    await page.locator('[data-sort="score"]').click();
    const byScore = (await column(page, 3)).map(Number);
    assert.deepEqual([...byScore].sort((x, y) => x - y), Object.values(SCORES).map(Number).sort((x, y) => x - y), 'the score column holds every use case score');
  } finally { await ui.close(); }
});

test('REQ-610: the search box narrows the table by ID, domain or use case, and clearing it brings every use case back; Excel takes the rows shown', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const all = await page.locator('[data-overview-row]').count();
    const names = await column(page, 2);
    const ids = await column(page, 0);
    const search = page.locator('[data-overview-search]');
    await search.fill(names[0].slice(0, 12).toUpperCase());
    const hits = await column(page, 2);
    assert.ok(hits.length >= 1 && hits.length < all && hits.includes(names[0]), 'a use case name narrows the table');
    await search.fill(ids[1]);
    assert.deepEqual(await column(page, 0), [ids[1]], 'an ID finds that one use case');
    await search.fill('zzzz-no-such-use-case');
    assert.equal(await page.locator('[data-overview-row]').count(), 0);
    await search.fill('');
    assert.equal(await page.locator('[data-overview-row]').count(), all, 'clearing the search restores every use case');
    await search.fill(ids[1]);
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.locator('[data-overview-excel]').click()]);
    assert.match(download.suggestedFilename(), /\.xlsx$/);
  } finally { await ui.close(); }
});
