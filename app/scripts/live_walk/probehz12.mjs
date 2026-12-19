// hz12 probe: list the sessions and any built MVP Apps this App already holds (read-only GETs through the walk browser).
import { checks, main } from './rowwalk.mjs';
let out = {};
export const spec = {
  id: 'PROBE-hz12', title: 'read-only inventory of sessions', needs: [],
  route: () => '/',
  async steps(page) {
    out = await page.evaluate(async () => {
      const g = async (u) => { const r = await fetch(u); const t = await r.text(); return { status: r.status, text: t.slice(0, 6000) }; };
      const defaults = await g('/api/defaults');
      let d = {}; try { d = JSON.parse(defaults.text); } catch {}
      const db = d.inspire_database || d.inspireDatabase || ''; const wh = d.warehouse_id || d.warehouseId || '';
      const assets = [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u));
      return { assets, defaults, sessions: await g('/api/inspire/sessions?inspire_database=' + encodeURIComponent(db) + '&warehouse_id=' + encodeURIComponent(wh)) };
    });
    console.log('PROBE', JSON.stringify(out));
  },
  async expect() { const c = checks(); c.ok(out.sessions && out.sessions.status === 200, `sessions ${out.sessions && out.sessions.status}`); return c.failures; },
};
main(spec, import.meta.url);
