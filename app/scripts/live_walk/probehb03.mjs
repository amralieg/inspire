// hb03 probe: served asset hash and the sessions (with use-case counts) of the installed App.
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'hb03-probe', title: 'Served hash and sessions', needs: [],
  route: () => '/#/start',
  async steps(page) {
    await page.locator('body').waitFor();
    seen = await page.evaluate(async () => {
      const html = await (await fetch('/')).text();
      const d = await (await fetch('/api/defaults')).json();
      const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
      const r = await fetch(`/api/inspire/sessions?${q}`); const j = await r.json().catch(() => ({}));
      const l = Array.isArray(j) ? j : j.sessions || [];
      return { hash: [...new Set(html.match(/index-[\w-]+\.js/g) || [])], status: r.status, defaults: d, n: l.length, sessions: l.slice(0, 15) };
    });
    console.log('PROBE', JSON.stringify(seen).slice(0, 4000));
  },
  async expect() { const c = checks(); c.ok(seen.hash?.length, 'no hash'); return c.failures; },
};
main(spec, import.meta.url);
