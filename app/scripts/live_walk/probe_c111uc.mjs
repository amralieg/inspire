// REQ-353 probe: list the use cases of a finished Discover session (Usage: --session <id>).
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'REQ-c111-probe', title: 'List MVP state per use case', needs: ['session'],
  route: () => '/#/start',
  async steps(page, a) {
    await page.locator('[data-run]').first().waitFor({ timeout: 30000 }).catch(() => {});
    seen = await page.evaluate(async (id) => {
      const d = await (await fetch('/api/defaults')).json();
      const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}`;
      const r = await fetch(`/api/inspire/usecases?${q}&session_id=${id}`); const j = await r.json().catch(() => ({}));
      const l = Array.isArray(j) ? j : j.use_cases || j.usecases || [];
      return { status: r.status, n: l.length, keys: Object.keys(l[0]||{}), ucs: l.map((x) => ({ id: x.id, name: x.use_case, m: Object.fromEntries(Object.entries(x).filter(([k,v]) => /mvp|app_url|build/i.test(k) && v)) })).filter((x) => Object.keys(x.m).length) };
    }, a.session);
    console.log('PROBE', JSON.stringify(seen));
  },
  async expect() { const c = checks(); c.ok(seen.n > 0, `no use cases: ${JSON.stringify(seen)}`); return c.failures; },
};
main(spec, import.meta.url);
