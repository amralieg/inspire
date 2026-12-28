// REQ-619: a run with 500+ use cases loads. The Use cases list opens, "Show all N" names the same N the warehouse holds, and the last use case title shows within 3000 ms of the click.
// Usage: --session <run id> --count <N from SQL: SELECT count(*) FROM <inspire db>.__inspire_usecases WHERE session_id = <run id>> [--last <title of the last use case>]. Without --last the walk waits for all N rows to be mounted and times that.
import { checks, main } from './rowwalk.mjs';
export const BAR_MS = 3000;
export const spec = {
  id: 'REQ-619', title: 'A run with 500+ use cases loads and lists every row', needs: ['session', 'count'],
  route: (a) => `/#/review/${a.session}`,
  async expect(page, a) {
    const c = checks();
    // Served asset hash = build hash: the page's own script and stylesheet names must contain the build's entry hash.
    const served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((u) => /assets\//.test(u)));
    console.log(`REQ-619 served assets ${served.join(',')}`);
    if (a.build) c.ok(served.some((u) => u.includes(String(a.build))), `served assets ${served.join(',') || 'none'} do not contain build ${a.build}`);
    const list = page.getByRole('region', { name: 'Use case list' });
    if (!(await c.visible(list.locator('[data-use-case-row]'), 'the Use cases list shows no row', 90000))) return c.failures;
    const all = page.getByRole('button', { name: `Show all ${a.count}` });
    if (!(await c.visible(all, `no "Show all ${a.count}" button: the page does not name the ${a.count} use cases the warehouse holds`, 30000))) return c.failures;
    const start = Date.now();
    await all.first().click();
    const rows = list.locator('[data-use-case-row]');
    const last = a.last ? list.getByText(a.last, { exact: true }) : rows.nth(Number(a.count) - 1);
    if (await c.visible(last, a.last ? `the last use case title "${a.last}" never shows` : `the ${a.count}th row never mounts`, 30000)) {
      await last.first().scrollIntoViewIfNeeded();
      const ms = Date.now() - start;
      c.ok(ms < BAR_MS, `the last row shows ${ms} ms after the click, the bar is ${BAR_MS} ms`);
      c.ok((await rows.count()) >= Number(a.count), `only ${await rows.count()} of ${a.count} rows are on the page`);
      console.log(`REQ-619 last row after ${ms} ms`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
