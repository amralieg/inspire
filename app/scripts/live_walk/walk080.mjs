// REQ-080: the Review page of a use case built over the 10M-row fixture opens within the usual time. Usage: --session <run id> [--limit-seconds 30].
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-080', title: '10M-row use case: Review page opens its first row within the limit', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 120000 });
    a.openMs = await page.evaluate(() => performance.now());
  },
  async expect(page, a) {
    const c = checks();
    const limit = Number(a['limit-seconds'] || 30) * 1000;
    if (!(await c.visible(page.locator('[data-use-case-row]'), 'no use case row on the Review page'))) return c.failures;
    const ms = a.openMs ?? await page.evaluate(() => performance.now());
    c.ok(ms <= limit, `Review page took ${Math.round(ms)} ms to show its first row, limit ${limit} ms`);
    c.ok(await page.locator('[role=alert]').count() === 0, 'Review page shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
