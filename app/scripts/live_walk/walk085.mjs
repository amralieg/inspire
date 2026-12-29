// REQ-085: in the served nyctaxi and tpcds showcase demos My work (Performance) opens with no 404.
// Usage: --demo <nyctaxi|tpcds-retail> --mvp <mvp id> (needs the live Inspire App; bad responses are recorded by the walk log).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-085', title: 'Demo My work opens with no 404', needs: ['demo', 'mvp'],
  route: (a) => `/showcase/${a.demo}/mvp/${a.mvp}/`,
  async steps(page) { await page.getByRole('link', { name: /^Performance/ }).or(page.getByRole('button', { name: /^Performance/ })).first().click(); await page.waitForTimeout(4000); },
  async expect(page) {
    const c = checks();
    await c.visible(page.locator('[data-performance]'), 'My work (Performance) did not open');
    const body = await page.locator('body').innerText();
    c.ok(!/\b404\b|not found/i.test(body), 'My work shows a 404 or not found');
    c.ok(!(await page.locator('.tile-err').count()), 'My work shows a load error');
    return c.failures;
  },
};
main(spec, import.meta.url);
