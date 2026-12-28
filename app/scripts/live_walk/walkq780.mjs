// REQ-780: no ROI box on the home page or the Start wizard (use case rows/cards and the Results header need a finished discovery run: use --session ID to also check them).
import { checks, main } from './rowwalk.mjs';
const ROI = /\b(expected\s+)?ROI\b/i;
export const spec = {
  id: 'REQ-780', title: 'No ROI box on home, wizard, Results header or use case rows', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.seen = {};
    a.seen.home = await page.locator('body').innerText();
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.waitForTimeout(4000);
    a.seen.wizard = await page.locator('body').innerText();
    if (a.session) {
      await page.goto(`${new URL(page.url()).origin}/#/results/${a.session}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(6000);
      a.seen.results = await page.locator('body').innerText();
    }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(await page.locator('[data-wiz-step]').count() > 0, 'Start wizard did not open');
    for (const [k, t] of Object.entries(a.seen || {})) c.ok(!ROI.test(t), `ROI text visible on ${k}: ${(t.match(ROI) || [''])[0]}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
