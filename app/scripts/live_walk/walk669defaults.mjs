// REQ-669 install check (CLAUDE.md section 5): the setup wizard is skipped, the defaults endpoint says so, and the page serves its asset hash.
// Usage: submit_walk.py ... walk669defaults.mjs w669d  (runs at 1440x900 and 1280x800)
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-669-setup', title: 'Setup wizard skipped on the installed App', needs: [],
  route: () => '/#/home',
  async expect(page) {
    const c = checks();
    const d = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { status: r.status, j: await r.json().catch(() => null) }; });
    c.ok(d.status === 200, `/api/defaults http ${d.status}`);
    c.ok(d.j?.envSkipsSetupWizard === true, `envSkipsSetupWizard is ${d.j?.envSkipsSetupWizard}`);
    const body = await page.locator('body').innerText();
    c.ok(!/Setup Wizard/i.test(body), 'the page shows the Setup Wizard');
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    console.log('ASSETS ' + assets.join(' '), 'DEFAULTS ' + JSON.stringify({ envSkipsSetupWizard: d.j?.envSkipsSetupWizard, agentVersion: d.j?.agentVersion }));
    return c.failures;
  },
};
main(spec, import.meta.url);
