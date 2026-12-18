// Install proof (CLAUDE.md section 5): /api/defaults reports envSkipsSetupWizard=true; prints agentVersion and the served asset names.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'INSTALL-DEFAULTS', title: 'defaults endpoint skips the setup wizard', route: () => '/',
  async steps(page, a) {
    a.d = await page.evaluate(async () => { const r = await fetch('/api/defaults'); const j = await r.json().catch(() => ({})); return { s: r.status, skip: j.envSkipsSetupWizard, v: j.agentVersion }; });
    a.assets = (await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop()))).join(',');
    console.log('DEFAULTS', JSON.stringify(a.d), 'ASSETS', a.assets);
  },
  async expect(page, a) { const c = checks(); c.ok(a.d?.s === 200 && a.d.skip === true, `defaults ${JSON.stringify(a.d)}`); return c.failures; },
};
main(spec, import.meta.url);
