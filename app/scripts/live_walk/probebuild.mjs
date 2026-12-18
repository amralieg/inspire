// Read-only probe: prints implement history, status and diagnostics (first 1500 chars) of every use case that has a build row. Args: --session ID.
import { main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-BUILD', title: 'Implement build status probe', needs: [], route: () => '/#/home',
  async steps(page, a) {
    const out = await page.evaluate(async (sid) => {
      const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
      const base = { inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, session_id: String(sid) };
      const get = async (path, extra = {}) => { const r = await fetch(`${path}?${new URLSearchParams({ ...base, ...extra })}`); const t = await r.text(); return { s: r.status, t: t.slice(0, 1500) }; };
      const h = await (await fetch('/api/inspire/implement/history?' + new URLSearchParams(base))).json().catch(() => ({}));
      const rows = h.history || [];
      const res = { rows: rows.map((x) => [x.use_case_id, x.spec_version, x.status, x.created_at, x.updated_at, x.implement_run_id]), probes: [] };
      for (const uc of [...new Set(rows.map((x) => x.use_case_id))].slice(0, 3)) {
        res.probes.push({ uc, status: await get('/api/inspire/implement/status', { use_case_id: uc }), diag: await get('/api/inspire/implement/diagnostics', { use_case_id: uc }) });
      }
      return res;
    }, a.session);
    console.log('BUILDPROBE', new Date().toISOString(), JSON.stringify(out));
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
