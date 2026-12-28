// REQ-064 (rowwalk spec): a filter that has the same label in the top bar and as a Work column filter shares one state: choosing in the top bar shows on the column filter.
// Usage: --page <the generated App's first page id>. Reads only (filters are view state).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-064', title: 'Work page: top bar filter and column filter agree', needs: ['page'],
  route: () => '/',
  async steps(page, a) { await page.evaluate((h) => { location.hash = h; }, `#/${a.page}/work`); await page.locator('.fbar').first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {}); await page.waitForTimeout(1500); },
  async expect(page) {
    const c = checks();
    const field = page.locator('.fbar label', { has: page.locator('select') });
    const n = await field.count();
    for (let i = 0; i < n; i++) {
      const f = field.nth(i);
      const label = (await f.innerText()).split('\n')[0].trim();
      const colBtn = page.locator(`button[aria-label^="Filter ${label}"]`);
      if (!label || !await colBtn.count()) continue;
      const opts = await f.locator('select option').allInnerTexts();
      const pick = opts.find((o, k) => k > 0 && o.trim());
      if (!pick) continue;
      await f.locator('select').selectOption({ label: pick });
      await page.waitForTimeout(800);
      const said = await colBtn.first().getAttribute('aria-label');
      c.ok(said.includes(pick.trim()), `the top bar says ${label}: ${pick.trim()} but the column filter says "${said}"`);
      return c.failures;
    }
    c.ok(false, 'no filter with the same label in the top bar and as a column filter');
    return c.failures;
  },
};
main(spec, import.meta.url);
