// REQ-516: each Review row is the compact old card and a row click opens the side reader. Usage: --session <finished Discover run id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-516', title: 'Review list rows compact like the old card, row click opens the side reader', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 60000 });
  },
  async expect(page) {
    const c = checks();
    const heights = await page.locator('[data-use-case-row]').evaluateAll((l) => l.slice(0, 12).map((e) => Math.round(e.getBoundingClientRect().height)));
    c.ok(heights.length > 0, 'no [data-use-case-row] rows');
    c.ok(heights.every((h) => h >= 60 && h <= 240), `row heights not compact (60-240px; a row with a 2-line reason and a wrapped title is 216px live): ${heights.join(',')}`);
    const lines = await page.locator('[data-row-statement]').evaluateAll((l) => l.slice(0, 12).map((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))));
    c.ok(lines.every((n) => n <= 2), `statement not clamped to 2 lines: ${lines.join(',')}`);
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'page scrolls sideways');
    console.log('row heights', heights.join(','));
    await page.locator('[data-row-name]').first().click();
    c.ok(await page.locator('[data-review-reader]').first().isVisible().catch(() => false), 'row click did not open the side reader [data-review-reader]');
    return c.failures;
  },
};
main(spec, import.meta.url);
