// REQ-1410: the session routes run-figures and value/answers never answer 5xx on a fresh install (no __inspire_session table): 200 empty or 403, no TABLE_OR_VIEW_NOT_FOUND in the body.
// Usage: --session <numeric run id> --db <catalog.schema> --warehouse <id> --uc <use case id>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1410', title: 'run-figures and value/answers answer without a 5xx on a fresh install', needs: ['session', 'db', 'warehouse', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const reads = [];
    for (const sid of [a.session, '9100000000000000001']) for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
      const q = new URLSearchParams({ session_id: sid, inspire_database: a.db, warehouse_id: a.warehouse, ...(route.endsWith('answers') ? { use_case_id: a.uc } : {}) });
      const r = await page.request.get(new URL(`${route}?${q}`, page.url()).href);
      const text = await r.text();
      reads.push({ route, sid, status: r.status(), missingTable: /TABLE_OR_VIEW_NOT_FOUND/.test(text), head: text.slice(0, 100) });
    }
    page.__r = reads;
  },
  async expect(page) {
    const c = checks();
    for (const r of page.__r) {
      console.log(`REQ-1410 ${r.route} session=${r.sid} status=${r.status}`);
      c.ok(r.status < 500, `${r.route} session ${r.sid} answered HTTP ${r.status}: ${r.head}`);
      c.ok(!r.missingTable, `${r.route} session ${r.sid} leaks TABLE_OR_VIEW_NOT_FOUND`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
