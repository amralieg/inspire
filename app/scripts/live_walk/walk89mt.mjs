// C89-MISSINGTABLE-500: a fresh session, before any Discover run, has no __inspire_usecases / __inspire_value_answers tables.
// GET /api/inspire/run-figures and GET /api/inspire/value/answers must answer 2xx with an empty state, the Run (monitor) and Value (review) pages must load clean.
// Usage: --page monitor|review [--session <fresh numeric id>]. The session id defaults to a fresh one nobody has used.
import { checks, main } from './rowwalk.mjs';
const page = (a) => (a.page === 'review' ? 'review' : 'monitor');
const fresh = (a) => (a._sid ||= String(a.session || `9${Date.now()}`.slice(0, 15)));
export const spec = {
  id: 'C89-MISSINGTABLE-500', title: 'Fresh session before Discover: run-figures and value/answers answer 2xx, pages load clean', needs: [],
  route: (a) => `/#/${page(a)}/${fresh(a)}`,
  async steps(pg, a) {
    const d = await (await pg.request.get(pg.url().split('#')[0].replace(/\/$/, '') + '/api/defaults')).json().catch(() => ({}));
    a._defaults = d;
    await pg.waitForTimeout(6000);
  },
  async expect(pg, a) {
    const c = checks(); const base = pg.url().split('#')[0].replace(/\/$/, ''); const sid = fresh(a);
    const d = a._defaults || {}; const db = d.inspireDatabase || d.inspire_database || d.database || ''; const wh = d.warehouseId || d.warehouse_id || '';
    c.ok(!!db && !!wh, `defaults give no inspire database / warehouse (keys: ${Object.keys(d).join(',')})`);
    for (const route of ['run-figures', 'value/answers']) {
      const r = await pg.request.get(`${base}/api/inspire/${route}?inspire_database=${encodeURIComponent(db)}&warehouse_id=${encodeURIComponent(wh)}&session_id=${sid}`);
      const body = (await r.text()).slice(0, 160);
      console.log(`API ${route} session=${sid} -> ${r.status()} ${body}`);
      c.ok(r.status() >= 200 && r.status() < 300, `GET ${route} answered ${r.status()}: ${body}`);
    }
    c.ok((await pg.locator('body').innerText()).trim().length > 40, 'page is empty');
    return c.failures;
  },
};
main(spec, import.meta.url);
