// Read-only probe: prints implement history rows (use case, version, status, created, updated, run id) and the server clock. Args: --session ID.
import { main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-HIST6', title: 'Implement history probe', needs: [], route: () => '/#/home',
  async steps(page, a) {
    const out = await page.evaluate(async (sid) => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const p = new URLSearchParams({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, session_id: String(sid) });
      const r = await fetch('/api/inspire/implement/history?' + p);
      const j = await r.json().catch(() => ({}));
      return { status: r.status, date: r.headers.get('date'), rows: (j.history || []).map((x) => [x.use_case_id, x.spec_version, x.status, x.created_at, x.updated_at, x.implement_run_id]) };
    }, a.session);
    console.log('HIST', out.status, out.date, new Date().toISOString(), JSON.stringify(out.rows));
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
