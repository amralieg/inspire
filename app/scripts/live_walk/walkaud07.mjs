// REQ-AUD-07: the results tabs (Use cases, Overview) sit at the top middle of the page. Opens the read-only demo from Home, then checks the tab strip is horizontally centred in the viewport and above the content.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-AUD-07', title: 'Results tabs at the top middle of the page', needs: [],
  route: () => '/',
  async steps(page, a) {
    const demo = page.getByRole('button', { name: /Open the demo/ }).first();
    if (!(await demo.count())) await page.getByRole('button', { name: /Get Started/ }).first().click();
    await demo.waitFor({ state: 'visible', timeout: 60000 });
    await demo.click();
    const nav = page.getByRole('navigation', { name: 'Results sections' });
    await nav.waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(1500);
    a.obs = await page.evaluate(() => {
      const items = [...document.querySelectorAll('[data-results-nav-item]')].map((e) => e.getBoundingClientRect());
      const vw = document.documentElement.clientWidth;
      if (!items.length) return { n: 0, vw };
      const left = Math.min(...items.map((r) => r.left)); const right = Math.max(...items.map((r) => r.right));
      return { n: items.length, vw, left, right, centre: (left + right) / 2, top: Math.min(...items.map((r) => r.top)) };
    });
  },
  async expect(page, a) {
    const c = checks(); const o = a.obs || {};
    c.ok(o.n >= 2, `results tabs found: ${o.n}`);
    if (o.n) {
      c.ok(Math.abs(o.centre - o.vw / 2) <= 40, `tab strip centre ${Math.round(o.centre)} is not the page middle ${Math.round(o.vw / 2)}`);
      c.ok(o.top < 260, `tabs are not at the top: y=${Math.round(o.top)}`);
    }
    console.log('aud07 probe', JSON.stringify(o));
    return c.failures;
  },
};
main(spec, import.meta.url);
