// REQ-439: Run and all-runs value totals, with how the number was reached. Needs: --session. Written from the row's acceptance; syntax-checked only, never run against an installed App.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-439', title: 'Run and all-runs value totals, with how the number was reached', needs: ['session'],
  route: (a) => `/?session=${a.session}&page=value`,
  async steps(page, a) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    await c.visible(page.locator('[data-value-total]'), 'no value total on the page'); const b = await page.locator('body').innerText(); c.ok(/calculated/i.test(b) && /estimated/i.test(b), 'calculated and estimated split not shown'); c.ok(/How we got this number|How \?/i.test(b), 'no How we got this number view on a card');
    return c.failures;
  },
};
main(spec, import.meta.url);
