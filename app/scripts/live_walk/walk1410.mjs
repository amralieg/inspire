// REQ-1410: on a fresh install the session routes answer (403 or 200), never 500, before the __inspire_session table exists.
// Args: --nodb cat.schema (a scope with no session table) --warehouse ID.
import { checks, main } from './rowwalk.mjs';
const seen = {};
export const spec = {
  id: 'REQ-1410', title: 'run-figures and value/answers give no 500 before the session table exists', needs: ['nodb', 'warehouse'],
  expectedBad: ['403 GET /api/inspire/run-figures', '403 GET /api/inspire/value/answers'],
  route: () => '/#/home',
  async steps(page, a) {
    seen.out = await page.evaluate(async ({ warehouse, nodb }) => {
      const q = `inspire_database=${encodeURIComponent(nodb)}&warehouse_id=${encodeURIComponent(warehouse)}&session_id=987654321`;
      const get = async (p) => { const r = await fetch(`${p}?${q}`); return { status: r.status, text: (await r.text()).slice(0, 200) }; };
      return { figures: await get('/api/inspire/run-figures'), answers: await get('/api/inspire/value/answers') };
    }, { warehouse: a.warehouse, nodb: a.nodb });
    console.log('walk1410 probe', JSON.stringify(seen.out));
  },
  async expect() {
    const c = checks(); const o = seen.out;
    for (const [k, r] of Object.entries(o)) c.ok(r.status < 500 && !/TABLE_OR_VIEW_NOT_FOUND/.test(r.text), `${k} status ${r.status}: ${r.text}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
