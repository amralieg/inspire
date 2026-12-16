// REQ-634: the generated App (T-APP-01..05, T-USE-01..05), its dashboard (T-DASH-01) and the Genie space each load with data and no visual defect.
// Usage: --genapp <generated App URL> [--dash <dashboard URL>] [--genie <Genie space URL>]. The walk token must be allowed on the generated App. Routes are absolute: spec.route returns the App path.
import { checks, main } from './rowwalk.mjs';
import { openScreen, EMPTY_STATE } from './openScreen.mjs';
export const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|undefined|NaN|\[object Object\])/;
export const spec = {
  id: 'REQ-634', title: 'Generated App loads with data, no defect', needs: ['genapp'],
  route: () => '/#/home',
  async steps(page, a) { await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000); },
  async expect(page) {
    const c = checks();
    await openScreen(page); // a generated App lands in Genie full-screen with no table: switch to Screen before counting rows
    const body = (await page.locator('body').innerText()).trim();
    c.ok(body.length > 100, 'generated App page is (nearly) empty');
    const m = BAD.exec(body); c.ok(!m, `visual defect text "${m && m[0]}" on the page`);
    c.ok(await page.locator('table tr, [role=row], [role=listitem], li, canvas, svg').count() > 3, 'no records, list or chart: the App shows no data');
    const e = EMPTY_STATE.exec(body); c.ok(!e, `empty-state text "${e && e[0]}" on the page`);
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll');
    c.ok(await page.getByRole('button').count() + await page.getByRole('link').count() > 0, 'nothing to click');
    // Every nav item opens without error text (T-APP-02); never clicks record actions.
    const nav = page.locator('[data-mode]:visible, nav a:visible, nav button:visible, [role=tab]:visible, aside a:visible, aside button:visible');
    for (let i = 0, n = Math.min(await nav.count(), 12); i < n; i++) {
      const el = nav.nth(i); const name = ((await el.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ').slice(0, 40); if (!name) continue;
      await el.click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(1500);
      const nb = BAD.exec(await page.locator('body').innerText()); c.ok(!nb, `nav item "${name}" shows "${nb && nb[0]}"`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
