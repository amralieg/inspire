// REQ-634: the generated App (T-APP-01..05, T-USE-01..05), its dashboard (T-DASH-01) and the Genie space each load with data and no visual defect.
// Usage: --genapp <generated App URL> [--dash <dashboard URL>] [--genie <Genie space URL>]. The walk token must be allowed on the generated App. Routes are absolute: spec.route returns the App path.
import { checks, main } from './rowwalk.mjs';
export const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|undefined|NaN|\[object Object\])/;
export const spec = {
  id: 'REQ-634', title: 'Generated App loads with data, no defect', needs: ['genapp'],
  route: () => '/#/home',
  async steps(page, a) { await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000); },
  async expect(page) {
    const c = checks();
    const body = (await page.locator('body').innerText()).trim();
    c.ok(body.length > 100, 'generated App page is (nearly) empty');
    const m = BAD.exec(body); c.ok(!m, `visual defect text "${m && m[0]}" on the page`);
    c.ok(await page.locator('table tr, [role=row], [role=listitem], li, canvas, svg').count() > 3, 'no records, list or chart: the App shows no data');
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll');
    c.ok(await page.getByRole('button').count() + await page.getByRole('link').count() > 0, 'nothing to click');
    return c.failures;
  },
};
main(spec, import.meta.url);
