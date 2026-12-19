// REQ-1260 (G21): the Build MVP preflight answers in under 3000 ms on its first (cold) call. Times GET /api/inspire/implement/preflight
// with the wizard's own parameters: one cold call per screen (a different use case each, so no reply cache helps), then one repeat.
// Usage: --session <finished run id> --uc <use case id> --uc2 <another id> --db <catalog.schema> --warehouse <id> --result-table <catalog.schema.table> [--bar-ms 3000]
import { checks, main } from './rowwalk.mjs';
export const BAR_MS = 3000;
let n = 0;
export const spec = {
  id: 'REQ-1260', title: 'G21 Build MVP preflight cold under the 3000 ms bar', needs: ['session', 'uc', 'db', 'warehouse', 'result-table'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const uc = n++ ? (a.uc2 || a.uc) : a.uc;
    const q = new URLSearchParams({ session_id: a.session, warehouse_id: a.warehouse, inspire_database: a.db, use_case_id: uc, result_table: a['result-table'],
      app_name: '', alert: '0', genie: '0', dashboard: '1', share: '0', capabilities: '1' });
    const url = `/api/inspire/implement/preflight?${q}`;
    const time = async () => { const t = Date.now(); const r = await page.request.get(new URL(url, page.url()).href); const body = await r.json().catch(() => ({})); return { ms: Date.now() - t, status: r.status(), body }; };
    page.__g21 = { uc, cold: await time(), repeat: await time() };
  },
  async expect(page, a) {
    const c = checks(); const g = page.__g21; const bar = Number(a['bar-ms']) || BAR_MS;
    c.ok(g.cold.status === 200, `cold preflight status ${g.cold.status}`);
    c.ok(g.cold.ms < bar, `cold preflight ${g.cold.ms} ms is not under ${bar} ms (${g.uc})`);
    console.log(`G21 ${g.uc} cold=${g.cold.ms}ms repeat=${g.repeat.ms}ms status=${g.cold.status} ok=${g.cold.body.ok} unknown=${JSON.stringify(g.cold.body.unknown || [])} probe_ms=${JSON.stringify(g.cold.body.probe_ms || {})} sources=${JSON.stringify((g.cold.body.checks || {}).sources || {}).slice(0, 200)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
