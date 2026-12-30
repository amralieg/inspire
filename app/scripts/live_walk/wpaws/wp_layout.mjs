import { checks, main } from '../rowwalk.mjs';
const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|undefined|NaN|\[object Object\])/;
export const LAYOUTS = {
  review: { tab: /review/i, label: /review/i },
  accuracy: { tab: /accuracy/i, label: /accuracy/i, route: 'performance' },
  explore: { tab: /explore/i, label: /explore/i },
  ask: { tab: /ask/i, label: /ask/i },
  scenarios: { tab: /scenario/i, label: /scenario/i },
  plan: { tab: /plan/i, label: /plan/i },
};
export const spec = {
  id: 'REQ-1170', title: 'Each MVP App layout opens, labels its mode and shows data', needs: ['layout'],
  route: () => '/',
  async steps(page, a) {
    const L = LAYOUTS[a.layout]; if (!L) throw new Error(`--layout one of ${Object.keys(LAYOUTS)}`);
    await page.waitForTimeout(6000);
    const tab = page.getByRole('tab', { name: L.tab }).or(page.getByRole('link', { name: L.tab })).or(page.getByRole('button', { name: L.tab })).first();
    if (await tab.count()) { await tab.click({ timeout: 10000 }).catch(() => {}); await page.waitForTimeout(4000); }
    else if (L.route) { await page.evaluate((r) => { location.hash = location.hash.replace(/\/[^/]*$/, `/${r}`); }, L.route); await page.waitForTimeout(4000); }
  },
  async expect(page, a) {
    const c = checks(); const L = LAYOUTS[a.layout]; const body = (await page.locator('body').innerText()).trim();
    c.ok(body.length > 100, `${a.layout}: page is (nearly) empty`);
    const m = BAD.exec(body); c.ok(!m, `${a.layout}: visual defect text "${m && m[0]}"`);
    c.ok(L.label.test(body), `${a.layout}: the mode label ${L.label} is not on the page (no title or active tab)`);
    c.ok(await page.locator('table tr:visible, [role=row]:visible, [role=listitem]:visible, canvas:visible, svg:visible, input:visible, textarea:visible').count() > 2, `${a.layout}: no data, chart or input shown`);
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${a.layout}: sideways scroll`);
    return c.failures;
  },
};
main(spec, import.meta.url);
