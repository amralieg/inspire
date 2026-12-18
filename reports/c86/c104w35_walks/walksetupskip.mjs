// SETUP-SKIP: on an installed build the setup wizard is skipped: /api/defaults says so and the home page shows no wizard. Also records the served asset names.
import { checks, main } from './rowwalk.mjs';
let defaults = null; let assets = [];
export const spec = {
  id: 'SETUP-SKIP', title: 'Setup wizard skipped on an installed build', needs: [],
  route: () => '/',
  async steps(page) {
    defaults = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { status: r.status, body: await r.json().catch(() => null) }; });
    assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((s) => /assets\//.test(s)));
    console.log('DEFAULTS', JSON.stringify(defaults).slice(0, 600)); console.log('ASSETS', assets.join(' '));
  },
  async expect(page) {
    const c = checks();
    c.ok(defaults && defaults.status === 200, 'api/defaults not 200');
    c.ok(defaults?.body?.envSkipsSetupWizard === true, 'envSkipsSetupWizard is not true');
    const t = (await page.locator('body').innerText()).toLowerCase();
    c.ok(!/setup wizard|set up inspire|welcome to setup|choose.*warehouse/.test(t), 'wizard text on home');
    c.ok(/discover/.test(t), 'home page not shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
