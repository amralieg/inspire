// REQ-593g-2: a valued use case's page shows the 3-year projection (Year 1-3, low, likely, high).
// Usage: no args. Start -> Get Started -> open a use case with a value -> its card shows the projection. No projection on a valued card is a FAIL.
import { checks, main } from './rowwalk.mjs';
const seen = {};
export const spec = {
  id: 'REQ-593g-2', title: 'Use case page shows the 3-year projection', needs: [],
  route: () => '/',
  async steps(page) {
    await page.waitForTimeout(2000);
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(6000);
    const uc = page.locator('[data-uc-card], [data-use-case-id]').first();
    await uc.click({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(3000);
    seen.body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  },
  async expect() {
    const c = checks();
    c.ok(/Year 1/.test(seen.body) && /Year 3/.test(seen.body), 'the card shows no Year 1-3 projection');
    c.ok(/Low/.test(seen.body) && /Likely/.test(seen.body) && /High/.test(seen.body), 'the projection lacks Low, Likely, High');
    return c.failures;
  },
};
main(spec, import.meta.url);
