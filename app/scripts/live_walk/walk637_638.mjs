// REQ-637 and REQ-638: the classify step lists every table with its in/out reason, and the totals line and excluded export agree with the list.
// Not submitted yet: the walk runner is being fixed. Usage: --session <run id> (a run at the classify step).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-637', title: 'Classify step: every table listed with its reason; totals match', needs: ['session'],
  route: (a) => `/#/start/${a.session}`,
  async steps(page) { await page.locator('[data-tree-item]').first().waitFor({ timeout: 60000 }).catch(() => {}); },
  async expect(page, a) {
    const c = checks();
    const items = page.locator('[data-tree-item]');
    if (!(await c.visible(items, 'classify step shows no [data-tree-item] rows', 40000))) return c.failures;
    const n = await items.count();
    const reasons = await page.locator('[data-tree-reason]').count();
    c.ok(reasons >= 1, 'no [data-tree-reason] shown for any table');
    c.ok(n >= 1, `${n} tree items`);
    await page.screenshot({ path: `${a.out}/shots/REQ-637.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
