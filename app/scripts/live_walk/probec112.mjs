// c112wb5 recon: served asset names, /api/defaults (setup wizard skipped) and the session list of the installed App.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'C112-RECON', title: 'served hash, defaults and sessions', needs: [],
  route: () => '/',
  async steps(page) {
    const r = await page.evaluate(async () => {
      const get = async (p) => { const x = await fetch(p); const t = await x.text(); return { s: x.status, h: t.slice(0, 1500) }; };
      return { defaults: await get('/api/defaults'), sessions: await get('/api/sessions'), runs: await get('/api/runs') };
    });
    console.log('RECON', JSON.stringify(r));
    console.log('BODY', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 600));
  },
  async expect() { return checks().failures; },
};
main(spec, import.meta.url);
