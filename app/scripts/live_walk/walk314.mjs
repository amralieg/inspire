// REQ-314: Load groups on a table the signed-in person cannot read answers HTTP 403 with the Permission Required payload (the GRANT statements), never 500.
// Usage: --denied <c.s.t the walk identity cannot read> --readable <c.s.t it can read> --warehouse <warehouse id> --column <text column>.
// The same POST the Load groups control sends (DataFilters.jsx, implementRoutes.js group-counts), sent from the App's own page so the walk's 403 and console line are recorded.
import { checks, main } from './rowwalk.mjs';
const post = (page, a, table) => page.evaluate(async ({ w, table, column }) => {
  const r = await fetch(`/api/inspire/implement/group-counts?warehouse_id=${encodeURIComponent(w)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ table, columns: [column], filters: [], window: {} }),
  });
  let body = null; try { body = await r.json(); } catch { /* not json */ }
  return { status: r.status, body };
}, { w: a.warehouse, table, column: a.column || 'region' });
export const spec = {
  id: 'REQ-314', title: 'Load groups on a denied table answers 403 with the Permission Required payload, never 500', needs: ['denied', 'readable', 'warehouse'],
  expectedBad: ['403 POST /api/inspire/implement/group-counts'],
  route: () => '/',
  async steps(page, a) {
    await page.waitForTimeout(3000);
    page.__res = { denied: await post(page, a, a.denied), readable: await post(page, a, a.readable) };
  },
  async expect(page, a) {
    const c = checks();
    const served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet][href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((u) => /assets\/index-/.test(u)));
    console.log(`[served assets] ${served.join(',')}`); const r = page.__res || {};
    c.ok(r.denied?.status === 403, `denied table answered ${r.denied?.status}, expected 403 ${JSON.stringify(r.denied?.body || {}).slice(0, 200)}`);
    const perms = r.denied?.body?.permissions;
    c.ok(Array.isArray(perms) && perms.length > 0, 'denied answer carries no permissions payload');
    c.ok((perms || []).flatMap((p) => p.statements || []).some((s) => /GRANT SELECT ON TABLE/.test(s)), 'denied payload names no GRANT SELECT statement');
    c.ok(r.readable?.status === 200, `readable table (must-exclude) answered ${r.readable?.status}, expected 200`);
    console.log(`[REQ-314] denied=${r.denied?.status} readable=${r.readable?.status} statements=${JSON.stringify((perms || []).flatMap((p) => p.statements || [])).slice(0, 300)} groups=${JSON.stringify(r.readable?.body || {}).slice(0, 300)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
