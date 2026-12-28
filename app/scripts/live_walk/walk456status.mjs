// REQ-456-status: served asset hash equals the build's, the home page loads at both viewports with no console error or 4xx/5xx. The grants half
// (account users + App service principal hold USE CATALOG and USE SCHEMA) is proven by SHOW GRANTS in the result file.
// Usage: --built <main bundle file name, e.g. index-XXXX.js>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-456-status', title: 'Fixed build served (asset hash = build); App loads', needs: ['built'],
  route: () => '/',
  async steps(page) { await page.waitForTimeout(3000); },
  async expect(page, a) {
    const c = checks();
    const srcs = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')));
    console.log('SERVED_SCRIPTS ' + JSON.stringify(srcs));
    c.ok(srcs.some((s) => s.endsWith('/' + a.built) || s === a.built), `served scripts ${JSON.stringify(srcs)} do not include built ${a.built}`);
    c.ok((await page.locator('body').innerText()).trim().length > 20, 'home page has no text');
    return c.failures;
  },
};
main(spec, import.meta.url);
