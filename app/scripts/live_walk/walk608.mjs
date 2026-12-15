// REQ-608: the landing page's primary path reaches the wizard. Opens the landing page, clicks Get Started (then Start New Discovery when the home page asks for it) and expects the wizard Start step.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-608', title: 'Landing page: Get Started leads to the wizard', needs: [],
  route: () => '/',
  async steps(page, a) {
    a.landing = await page.getByRole('button', { name: /Get Started/ }).count();
    if (a.landing) { await page.getByRole('button', { name: /Get Started/ }).first().click(); await page.waitForTimeout(2500); }
    const start = page.getByRole('button', { name: 'Start New Discovery' });
    if (!(await page.locator('[data-wiz-step=start]').count()) && await start.count()) { await start.first().click(); await page.waitForTimeout(2000); }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.landing > 0, 'no Get Started button on the landing page');
    await c.visible(page.locator('[data-wiz-step=start]'), 'the wizard Start step is not shown after Get Started');
    return c.failures;
  },
};
main(spec, import.meta.url);
