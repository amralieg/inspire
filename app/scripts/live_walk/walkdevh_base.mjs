// walkdevH base: /api/defaults (envSkipsSetupWizard), served asset names, then the home screen controls at both viewports.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'DEVH-BASE', title: 'Installed build serves defaults and assets', needs: [],
  route: () => '/#/home',
  async steps(page) { await page.waitForTimeout(3000); },
  async expect(page) {
    const c = checks();
    const d = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { s: r.status, j: await r.json().catch(() => ({})) }; });
    console.log('DEFAULTS', d.s, JSON.stringify(d.j).slice(0, 400));
    c.ok(d.s === 200 && d.j.envSkipsSetupWizard === true, `envSkipsSetupWizard is ${d.j.envSkipsSetupWizard}`);
    const scripts = await page.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean));
    console.log('ASSETS', JSON.stringify(scripts));
    const ctl = await page.evaluate(() => [...document.querySelectorAll('button,a,[role=button],[role=tab]')].filter((e) => e.offsetParent).map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().slice(0, 60)));
    console.log('CONTROLS', JSON.stringify(ctl));
    console.log('BODY', JSON.stringify((await page.locator('body').innerText()).slice(0, 700)));
    return c.failures;
  },
};
main(spec, import.meta.url);
