// REQ-091: on the Build page, ticking "Apps" lists only builds that have an App; unticking restores the list.
// Usage: --session <run id> --with "<title of the build WITH an App>" --without "<title of the build WITHOUT an App>"
import { checks, main } from './rowwalk.mjs';
// The top nav reads "04 Build" (number prefix), so the tab name is matched with the optional number.
export const BUILD_TAB = /^(?:\d+\s*)?Build\b(?! MVP)/;
// The list is the "Use cases" nav; the detail panel keeps showing the selected build, so titles are looked up inside the nav only.
export const railOf = (page) => page.getByRole('navigation', { name: 'Use cases' });
export const spec = {
  id: 'REQ-091', title: 'Build page: tick Apps lists only builds with an App', needs: ['session', 'with', 'without'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.waitForTimeout(4000);
    const tab = page.getByRole('tab', { name: BUILD_TAB }).or(page.getByRole('link', { name: BUILD_TAB })).or(page.getByRole('button', { name: BUILD_TAB }));
    await tab.first().click({ timeout: 30000 });
    await page.waitForTimeout(4000);
  },
  async expect(page, a) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-asset-filter="app"]'), 'Apps filter checkbox [data-asset-filter=app] not shown', 40000))) return c.failures;
    const box = page.locator('[data-asset-filter="app"]');
    const has = async (t) => (await railOf(page).getByText(t, { exact: false }).count()) > 0;
    c.ok(await has(a.with) && await has(a.without), 'before ticking, both builds are not listed');
    await box.check();
    await page.waitForTimeout(1500);
    c.ok(await has(a.with), 'ticked Apps: the build with an App vanished');
    c.ok(!(await has(a.without)), 'ticked Apps: the build WITHOUT an App is still listed');
    await page.screenshot({ path: `${a.out}/shots/REQ-091_ticked.png` }).catch(() => {});
    await box.uncheck();
    await page.waitForTimeout(1500);
    c.ok(await has(a.with) && await has(a.without), 'unticked Apps: the list is not restored');
    return c.failures;
  },
};
main(spec, import.meta.url);
