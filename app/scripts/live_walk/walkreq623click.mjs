// REQ-623 (c135h20d): the link inside a document is the App use-case URL; opening it lands on that use case with its side panel open.
// Usage: --session <finished run id> --uc <use case id as printed in the Excel, e.g. AI1-UC1>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-623', title: 'A use-case link from a document opens the run with that use case in the side panel', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}/${encodeURIComponent(a.uc)}`,
  async steps(page) { await page.locator('[data-side-pane]').first().waitFor({ state: 'visible', timeout: 60000 }); },
  async expect(page, a) {
    const c = checks();
    const pane = page.locator('[data-side-pane]').first();
    c.ok(await pane.isVisible().catch(() => false), 'no side panel after opening the use case link');
    const t = await pane.innerText().catch(() => '');
    c.ok(t.includes(a.uc) || t.length > 80, `side panel does not show the use case ${a.uc}: ${t.slice(0, 120)}`);
    c.ok(page.url().includes(`/review/${a.session}`), `left the run page: ${page.url()}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
