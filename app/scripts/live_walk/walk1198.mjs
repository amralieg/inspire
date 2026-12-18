// REQ-1198: C67 page-load: the home page and the Review page of a finished run each load with content, no console error, no 4xx/5xx, at both screens.
// Usage: --session <finished run id>. Records the load time of each route in the row failures only when over the limit (30 s).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1198', title: 'Page-load: home and Review route load with content at both screens', needs: ['session'],
  route: () => '/',
  async expect(page, a) {
    const c = checks();
    const t0 = Date.now();
    c.ok(((await page.locator('body').innerText()).trim().length) > 50, 'home page has no content');
    c.ok(Date.now() - t0 < 30000, 'home read took over 30 s');
    const t1 = Date.now();
    await page.goto(page.url().split('#')[0] + `#/review/${a.session}`, { waitUntil: 'domcontentloaded' });
    await c.visible(page.getByRole('tab', { name: /^Overview/ }), 'Review page shows no Overview tab', 30000);
    c.ok(Date.now() - t1 < 30000, 'Review route took over 30 s');
    c.ok(!/(Traceback|Something went wrong|Internal Server Error|undefined|NaN|\[object Object\])/.test(await page.locator('body').innerText()), 'error text on page');
    return c.failures;
  },
};
main(spec, import.meta.url);
