// REQ-1129: the Discover step must not be refused: POST /api/run/check answers without a 403 once the data step is done.
// Usage: --session <run id of a run stuck after the data step>.
import { checks, main } from './rowwalk.mjs';
export const refusedChecks = (entries) => entries.filter((e) => /\/api\/run\/check(\?|$)/.test(e.name) && e.responseStatus === 403);
export const spec = {
  id: 'REQ-1129', title: 'Discover step: run check is not refused (403)', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(6000); },
  async expect(page) {
    const c = checks();
    const entries = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => ({ name: e.name, responseStatus: e.responseStatus })));
    const refused = refusedChecks(entries);
    c.ok(refused.length === 0, `POST /api/run/check was refused with 403 ${refused.length} time(s) in the Discover step`);
    return c.failures;
  },
};
main(spec, import.meta.url);
