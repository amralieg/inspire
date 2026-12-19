// rwAr1: served build check. Reads the index-*.js the App serves and /api/defaults (envSkipsSetupWizard must be true).
// Usage: --expectIndex index-XXXX.js. Read only.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'SERVED', title: 'Served index asset equals the build and the defaults endpoint skips the setup wizard', needs: ['expectIndex'],
  route: () => '/#/home',
  async steps(page, a) {
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    a.defaults = await page.evaluate(async () => { const r = await fetch('/api/defaults'); const j = await r.json().catch(() => ({})); return { status: r.status, envSkipsSetupWizard: j.envSkipsSetupWizard, agentVersion: j.agentVersion }; });
    console.log('ASSETS', a.assets.join(' '));
    console.log('DEFAULTS', JSON.stringify(a.defaults));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.assets.some((n) => /^index-.*\.js$/.test(n) && n === a.expectIndex), `served ${a.assets.filter((n) => /^index-/.test(n)).join(',')} expected ${a.expectIndex}`);
    c.ok(a.defaults.status === 200 && a.defaults.envSkipsSetupWizard === true, `defaults ${JSON.stringify(a.defaults)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
