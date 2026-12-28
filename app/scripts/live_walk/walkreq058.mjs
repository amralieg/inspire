// REQ-058 (rowwalk spec): the Overdue tab lists records due-first (earliest due date first).
// Usage: --page <the generated App's first page id>. Reads only.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-058', title: 'Work page Overdue tab: due-first order', needs: ['page'],
  route: () => '/',
  async steps(page, a) { await page.evaluate((h) => { location.hash = h; }, `#/${a.page}/work`); await page.locator('[data-tab]').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}); await page.locator('[data-tab="overdue"]').first().click().catch(() => {}); await page.waitForTimeout(1500); },
  async expect(page) {
    const c = checks();
    c.ok(await page.locator('[data-tab="overdue"]').count() > 0, 'no Overdue tab on the Work page');
    const heads = await page.locator('th').allInnerTexts();
    const col = heads.findIndex((h) => /due/i.test(h));
    if (!c.ok(col >= 0, 'no Due column in the Overdue list')) return c.failures;
    const cells = await page.locator('tbody tr').evaluateAll((rows, i) => rows.map((r) => (r.children[i]?.innerText || '').trim()), col);
    const times = cells.map((t) => Date.parse(t)).filter((n) => !Number.isNaN(n));
    c.ok(times.length >= 2, `fewer than 2 dated rows to compare: ${cells.length} rows`);
    c.ok(times.every((t, i) => i === 0 || times[i - 1] <= t), `Overdue rows are not due-first: ${cells.slice(0, 8).join(' | ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
