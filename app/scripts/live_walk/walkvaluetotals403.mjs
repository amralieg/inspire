// C75-VALUETOTALS-403: Review of a session the person can open reads GET /api/inspire/value/totals with 200 and logs no console error or 4xx/5xx.
// Usage: --session <run id>.
import { checks, main } from './rowwalk.mjs';
const seen = [];
export const spec = {
  id: 'C75-VALUETOTALS-403', title: 'Review: value/totals answers 200, no console error', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    page.on('response', (r) => { if (r.url().includes('/api/inspire/value/totals')) seen.push(r.status()); });
    await page.reload({ waitUntil: 'domcontentloaded' }); // the totals read fires on load: listen first, then reload
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(5000);
  },
  async expect() {
    const c = checks();
    c.ok(seen.length > 0, 'Review never called value/totals');
    c.ok(seen.length > 0 && seen.every((s) => s === 200), `value/totals answered ${seen.join(',')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
