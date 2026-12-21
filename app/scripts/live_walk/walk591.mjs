// REQ-591: a use case is streamed to the Monitoring board as soon as it is discovered, while the run is still working.
// Usage: --genapp <built App URL> --session <id of a run that is in Discover>. Waits for the first [data-live-use-case] card before the run ends.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-591', title: 'Use cases stream onto the Monitoring board while the run works', needs: ['genapp', 'session'],
  route: () => '/',
  async steps(page, a) {
    await page.goto(`${String(a.genapp).replace(/\/$/, '')}/#/monitor/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('[data-live-use-case]').first().waitFor({ state: 'visible', timeout: Number(a.waitMs) || 600000 }).catch(() => {});
  },
  async expect(page) {
    const c = checks();
    c.ok((await page.locator('[data-live-use-case]').count()) > 0, 'no use case card streamed onto the board');
    c.ok(!/\b(finished|complete[d]?)\b/i.test(await page.locator('[data-run-state]').first().innerText().catch(() => '')), 'the run had already ended when the card was first seen');
    return c.failures;
  },
};
main(spec, import.meta.url);
