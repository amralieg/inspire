// REQ-629 (hb08): the run job carries the two value tags, and the value the Start page shows for the run matches the stake tag after the run.
// The tags have no page of their own; this row opens Get Started and reports the run card value so it can be compared with the job tags read through the Jobs API (compared by the caller).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-629', title: 'Run value tags are present and refreshed after a run', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.served = await page.evaluate(() => [...document.scripts].map((s) => s.src).filter((u) => /\/assets\/index-[^/]*\.js/.test(u)).map((u) => u.split('/assets/')[1]).join(','));
    console.log(`SERVED ${a.served} BUILT ${a.built || '?'}`);
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 20000 });
    // The per-run value loads from /value/totals, slow on a cold first request: wait until no card says Not calculated (up to 60 s) and record how long it took.
    const t0 = Date.now();
    await page.waitForFunction(() => document.querySelectorAll('[data-run]:not([data-run="demo"])').length > 0 && !document.querySelector('[data-run-boxes-loading],[data-run-value-state="not-calculated"]'), null, { timeout: 60000 }).catch(() => {});
    a.settleMs = Date.now() - t0;
    console.log(`VALUE SETTLED after ${a.settleMs} ms`);
    const more = page.getByRole('button', { name: /Show \d+ more run/ });
    if (await more.count()) await more.first().click().catch(() => {});
    a.cards = await page.locator('[data-run]:not([data-run="demo"])').evaluateAll((els) => els.map((el) => ({
      id: el.getAttribute('data-run'), value: el.querySelector('[data-run-value-total]')?.innerText.trim() || el.querySelector('[data-run-value-state]')?.innerText.trim() || '',
    })));
    console.log('RUN CARDS ' + JSON.stringify(a.cards));
  },
  async expect(page, a) {
    const c = checks();
    if (a.built) c.ok(String(a.served).includes(a.built), `served asset ${a.served} != built ${a.built}`);
    c.ok((a.cards || []).length > 0, 'no run cards on the start page');
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
