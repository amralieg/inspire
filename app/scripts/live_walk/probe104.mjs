// Probe of an installed App: showcases, run list, tabs. Read-only; prints one line per endpoint.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-104', title: 'What data the installed App holds', needs: [],
  route: () => '/',
  async steps(page) {
    const out = await page.evaluate(async () => {
      const r = {};
      const q = 'inspire_database=amr_ali_cat._inspire&warehouse_id=7c313dcbcd3119c1';
      for (const p of ['/api/showcase', `/api/inspire/sessions?${q}`, `/api/inspire/results?${q}&session_id=1797687145569816935`, '/api/me']) {
        try { const x = await fetch(p); const t = await x.text(); r[p] = `${x.status} ${t.slice(0, 400)}`; } catch (e) { r[p] = String(e); }
      }
      return r;
    });
    for (const [k, v] of Object.entries(out)) console.log('PROBE', k, v.replace(/\n/g, ' '));
    console.log('PROBE text', (await page.evaluate(() => document.body.innerText)).slice(0, 600).replace(/\n/g, ' | '));
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
