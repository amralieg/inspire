// Read-only probe: the portfolio view lists each session's built MVPs (session id, use case id, title, status). No args needed.
import { main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-MVPS', title: 'Built MVP list probe', needs: [], route: () => '/#/home',
  async steps(page) {
    const out = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const p = new URLSearchParams({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId });
      const r = await fetch('/api/inspire/portfolio?' + p);
      const j = await r.json().catch(() => ({}));
      return { status: r.status, keys: Object.keys(j), text: JSON.stringify(j.mvps || j).slice(0, 6000) };
    });
    console.log('MVPS', JSON.stringify(out));
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
