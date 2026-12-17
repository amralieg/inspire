// REQ-1410: with __inspire_session absent, run-figures and value/answers answer 200 (a missing table is no scope), and the pages that call them open without an error.
// Usage: --session <numeric id that has no row anywhere> (default 1).
import { checks, main } from './rowwalk.mjs';
import * as lib from './walklib.mjs';

async function read(page, path) {
  const d = await (await page.context().request.get(`${lib.APP}/api/defaults`)).json().catch(() => ({}));
  const db = d.inspire_database || d.inspireDatabase || d.database || '';
  const wh = d.warehouse_id || d.warehouseId || '';
  const q = new URLSearchParams({ inspire_database: db, warehouse_id: wh, session_id: SESSION }).toString();
  const r = await page.context().request.get(`${lib.APP}${path}?${q}`);
  return { status: r.status(), body: (await r.text()).slice(0, 200), db, wh };
}
let SESSION = '1';
export const spec = {
  id: 'REQ-1410', title: 'run-figures and value/answers answer 200 when __inspire_session is absent', needs: [],
  route: (a) => { SESSION = String(a.session || '1'); return `/#/review/${SESSION}`; },
  async steps(page) {
    for (const p of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
      const r = await read(page, p);
      console.log(`API ${p} session=${SESSION} status=${r.status} haveDb=${!!r.db} haveWh=${!!r.wh} body=${r.body.replace(/\s+/g, ' ').slice(0, 120)}`);
      (spec.api ||= {})[p] = r;
    }
    await lib.settle(page, 4000);
  },
  async expect(page) {
    const c = checks();
    for (const [p, r] of Object.entries(spec.api || {})) {
      c.ok(r.db && r.wh, `${p}: defaults gave no inspire_database or warehouse_id`);
      c.ok(r.status === 200, `${p}: HTTP ${r.status}, expected 200 (${r.body})`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
