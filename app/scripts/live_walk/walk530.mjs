// REQ-530 (umbrella, UX "love the app"): the installed build serves its home at both screens with no console error and no 4xx/5xx, and the
// served bundle is the built one (the asset hash names are recorded in the row so the coordinator can compare them with the build).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-530', title: 'Installed build serves the App at 1440x900 and 1280x800, served asset hash recorded', needs: [],
  route: () => '/',
  async steps(page) { await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet][href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')));
    c.ok(assets.some((a) => /assets\/.+-[A-Za-z0-9_-]{6,}\.(js|css)/.test(a)), `no hashed asset served: ${assets.join(',')}`);
    console.log(`ASSETS ${assets.join(' ')}`);
    const text = (await page.locator('body').innerText().catch(() => '')).trim();
    c.ok(text.length > 40, 'the home page shows no text');
    return c.failures;
  },
};
main(spec, import.meta.url);
