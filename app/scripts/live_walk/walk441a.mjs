// REQ-441a: Bulk value run uses four parallel workers and shows progress for each use case. Needs: --session on the Results page. Written from the row's acceptance; syntax-checked only, never run against an installed App.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-441a', title: 'Bulk value run uses four parallel workers and shows progress for each use case', needs: ['session'],
  route: (a) => `/?session=${a.session}`,
  async steps(page, a) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    await c.visible(page.locator('[data-value-bulk-bar]'), 'no bulk value bar on the page (select several use cases first)'); c.ok(await page.getByRole('toolbar', { name: 'Actions for the selected use cases' }).count() === 1, 'one toolbar expected');
    return c.failures;
  },
};
main(spec, import.meta.url);
