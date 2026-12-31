// REQ-605: Review use case list, the Score and Value boxes sit centred under the SCORE and VALUE column headers (first 3 rows, 8 px tolerance).
// Usage: --session <run id with use cases>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-605', title: 'Use case list: Score and Value boxes centred under their headers', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 60000 }); await page.waitForTimeout(1500); },
  async expect(page) {
    const c = checks();
    for (const [key, sel] of [['score', '[data-score-box]'], ['value', '[data-value-box]']]) {
      const head = await page.locator(`[data-use-case-head] [data-sort-head="${key}"]`).first().boundingBox();
      if (!c.ok(head, `no ${key} column header`)) continue;
      const h = head.x + head.width / 2;
      let seen = 0;
      for (let i = 0; i < 3; i += 1) {
        const box = page.locator('[data-use-case-row]').nth(i).locator(sel).first();
        if (!(await box.count())) continue;
        seen += 1;
        const b = await box.boundingBox();
        const centre = b.x + b.width / 2;
        c.ok(Math.abs(centre - h) <= 8, `row ${i} ${key} box centre ${centre.toFixed(1)} vs header centre ${h.toFixed(1)}`);
      }
      c.ok(seen > 0, `no ${key} box measured in the first 3 rows`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
