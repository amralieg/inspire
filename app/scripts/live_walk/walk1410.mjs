// REQ-1410: right after a fresh install, before the session table exists, GET /api/inspire/run-figures and /value/answers answer 200 with an empty body, never 500 (TABLE_OR_VIEW_NOT_FOUND on __inspire_session).
// Usage: --database CATALOG.SCHEMA (a schema that does not exist: no session table) --warehouse ID. Reads both endpoints with the page's own session.
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-1410', title: 'run-figures and value/answers answer 200 before the session table exists', needs: ['database', 'warehouse'],
  route: () => '/',
  async steps(page, a) {
    this.res = await page.evaluate(async ({ database, warehouse }) => {
      const q = `inspire_database=${encodeURIComponent(database)}&warehouse_id=${encodeURIComponent(warehouse)}&session_id=1`;
      const out = {};
      for (const [k, p] of [['runFigures', '/api/inspire/run-figures'], ['valueAnswers', '/api/inspire/value/answers']]) {
        const r = await fetch(`${p}?${q}`, { headers: { accept: 'application/json' } });
        const t = await r.text();
        let j = null; try { j = JSON.parse(t); } catch { /* not JSON */ }
        out[k] = { status: r.status, isObject: !!j && typeof j === 'object', head: t.slice(0, 160) };
      }
      return out;
    }, { database: a.database, warehouse: a.warehouse });
  },
  async expect() {
    const c = checks();
    for (const k of ['runFigures', 'valueAnswers']) {
      const r = this.res?.[k];
      c.ok(r?.status === 200, `${k} answered HTTP ${r?.status}: ${r?.head}`);
      c.ok(r?.isObject, `${k} body is not JSON: ${r?.head}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
