// REQ-634 (dashboard part, T-DASH-01): the generated dashboard opens with a title, shows charts or tables with data and no visual defect.
// Usage: --dash <absolute dashboard URL> (the walk token must be allowed to view it). The App route is only a landing page; steps open the dashboard.
import { checks, main } from './rowwalk.mjs';
export const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|Unable to load|Failed to load|You do not have|Permission denied|\[object Object\]|\bNaN\b|\bundefined\b)/i;
export const spec = {
  id: 'REQ-634-dash', title: 'Generated dashboard loads with data, no defect', needs: ['dash'],
  route: () => '/',
  async steps(page, a) { await page.goto(a.dash, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(12000); },
  async expect(page) {
    const c = checks();
    const body = (await page.locator('body').innerText()).trim();
    c.ok(body.length > 100, 'dashboard page is (nearly) empty');
    const m = BAD.exec(body); c.ok(!m, `visual defect text "${m && m[0]}" on the dashboard`);
    c.ok(await page.locator('canvas, svg, table, [role=grid], [role=table], [data-testid*=widget], [class*=widget]').count() > 1, 'no chart, table or counter: the dashboard shows no data');
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll');
    return c.failures;
  },
};
main(spec, import.meta.url);
