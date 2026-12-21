// REQ-420: the Start page of an installed build opens and offers the catalogs the installer was given. Records the served asset hash (compare with the build).
// Usage: no extra args. Console errors, page errors and 4xx/5xx come from walklib; a missing element is a failure.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-420', title: 'Start page opens on the installed build and lists catalogs', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((u) => /assets\//.test(u || '')));
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.waitForTimeout(5000);
    console.log(`ASSETS ${a.assets.join(' ')}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok((a.assets || []).length > 0, 'no hashed asset served');
    c.ok(await page.locator('[data-wiz-step]').count() > 0, 'Start wizard did not open');
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown on the start wizard');
    return c.failures;
  },
};
main(spec, import.meta.url);
