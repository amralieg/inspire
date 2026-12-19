// Probe of an installed App: showcases, run list, tabs. Read-only; prints one line per endpoint.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-104', title: 'What data the installed App holds', needs: [],
  route: () => '/',
  async steps(page) {
    const out = await page.evaluate(async () => {
      const r = {};
      const API = '/api'; // a probe of routes that may be absent, so it is no page call for the route inventory
      for (const p of ['/showcase', '/runs', '/sessions', '/history', '/defaults'].map((x) => API + x)) {
        try { const x = await fetch(p); const t = await x.text(); r[p] = `${x.status} ${t.slice(0, 700)}`; } catch (e) { r[p] = String(e); }
      }
      return r;
    });
    for (const [k, v] of Object.entries(out)) console.log('PROBE', k, v.replace(/\n/g, ' '));
    console.log('PROBE text', (await page.evaluate(() => document.body.innerText)).slice(0, 600).replace(/\n/g, ' | '));
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
