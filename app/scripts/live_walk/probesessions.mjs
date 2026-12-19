// Read-only probe: lists the App's sessions (id, status, use case count, title fields). No args needed.
import { main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-SESSIONS', title: 'Session list probe', needs: [], route: () => '/#/home',
  async steps(page) {
    const out = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const p = new URLSearchParams({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId });
      const r = await fetch('/api/inspire/sessions?' + p);
      const j = await r.json().catch(() => ({}));
      const rows = (j.sessions || j.items || (Array.isArray(j) ? j : []));
      return { status: r.status, keys: Object.keys(j), n: rows.length, rows: rows.slice(0, 15).map((x) => JSON.stringify(x).slice(0, 400)) };
    });
    console.log('SESSIONS', JSON.stringify(out));
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
