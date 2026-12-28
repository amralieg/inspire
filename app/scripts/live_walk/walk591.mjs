// REQ-591: use cases stream onto the Monitoring board (data-live-use-case cards) while the discovery run is still working.
// Usage: --session <session id> --run <run id> of a Discover run that is still running. Read only: opens the monitor page, never presses Stop or Start.
import { checks, main } from './rowwalk.mjs';
const body = (page) => page.locator('body').innerText().catch(() => '');
export const spec = {
  id: 'REQ-591', title: 'Use cases stream to the Monitoring board while the run works', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}${a.run ? `/${a.run}` : ''}`,
  async steps(page, a) {
    const t0 = Date.now(); const maxS = Number(a['wait-cards'] || 240);
    for (let k = 0; (Date.now() - t0) / 1000 < maxS; k++) {
      if (await page.locator('[data-live-use-case]').count().catch(() => 0)) break;
      await page.waitForTimeout(3000);
    }
    a._firstCardSeconds = (Date.now() - t0) / 1000;
  },
  async expect(page, a) {
    const c = checks();
    const n = await page.locator('[data-live-use-case]').count();
    c.ok(n > 0, `no [data-live-use-case] card on the Monitoring board after ${a._firstCardSeconds}s`);
    const t = await body(page);
    c.ok(!/\b(Completed|Run complete|Finished)\b/i.test(t), 'run already finished: cannot show a card streamed while it works');
    console.log(`REQ-591 cards=${n} afterSeconds=${a._firstCardSeconds}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
