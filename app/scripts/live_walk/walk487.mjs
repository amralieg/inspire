// REQ-487: "Value across all runs" on the Runs page shows the one number and no per-run list.
// Usage: no args. Start -> Get Started -> Value across all runs. No number shown is a FAIL.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-487', title: 'All-runs value panel is the number only', needs: [],
  route: () => '/',
  async steps(page) {
    await page.waitForTimeout(2000);
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 20000 }).catch(() => {});
    await page.getByRole('button', { name: 'Value across all runs', exact: true }).click({ timeout: 30000 }).catch(() => {});
    await page.locator('[data-value-all-panel] [data-total-amount]').first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
  },
  async expect(page) {
    const c = checks();
    const panel = page.locator('[data-value-all-panel]');
    c.ok((await panel.count()) > 0, 'the all-runs panel did not open');
    c.ok((await panel.locator('[data-total-amount]').count()) > 0, 'the panel shows no number');
    c.ok((await panel.locator('table, tr, [data-all-runs-row]').count()) === 0, 'the panel still lists runs');
    return c.failures;
  },
};
main(spec, import.meta.url);
