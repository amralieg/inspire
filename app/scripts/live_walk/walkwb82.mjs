// wb82 (REQ-314, REQ-315): an access denial answers with the Permission Required payload, never 500; a table refusal offers Request access when a level up has a destination.
// Usage: --denied C.S.T (a table the signed-in person and the App cannot read) --idowned C.S.T2 (a table whose owner is a service principal id, in a schema or catalog with an email destination)
//        --warehouse ID --grantee NAME (the principal the GRANT names).
// Both rows are provoked through the page's own session on the installed App; the 403 is the refusal the row provokes (expectedBad).
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'WB82_314_315', title: 'REQ-314 group-counts denial is 403 with permissions; REQ-315 id-owned table still offers Request access',
  needs: ['denied', 'idowned', 'warehouse', 'grantee'],
  expectedBad: ['403 POST /api/inspire/implement/group-counts'],
  route: () => '/#/home',
  async steps(page, a) {
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    this.counts = await page.evaluate(async ({ table, warehouse }) => {
      const r = await fetch(`/api/inspire/implement/group-counts?warehouse_id=${encodeURIComponent(warehouse)}&table=${encodeURIComponent(table)}`, {
        method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ table, columns: ['grp'], filters: [], window: {} }),
      });
      const text = await r.text();
      let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
      return { status: r.status, json, head: text.slice(0, 300) };
    }, { table: a.denied, warehouse: a.warehouse });
    this.offer = await page.evaluate(async ({ table, grantee }) => {
      const r = await fetch('/api/access-request/check', {
        method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ statements: [`GRANT SELECT ON TABLE ${table} TO \`${grantee}\``] }),
      });
      const text = await r.text();
      let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
      return { status: r.status, json, head: text.slice(0, 400) };
    }, { table: a.idowned, grantee: a.grantee });
    console.log('R314', JSON.stringify({ status: this.counts.status, head: this.counts.head }));
    console.log('R315', JSON.stringify({ status: this.offer.status, head: this.offer.head }));
  },
  async expect() {
    const c = checks();
    const k = this.counts || {};
    c.ok(k.status === 403, `REQ-314: group-counts on a denied table answered HTTP ${k.status}, want 403: ${k.head}`);
    c.ok(Array.isArray(k.json?.permissions) && k.json.permissions.length > 0, `REQ-314: no Permission Required payload (permissions[]): ${k.head}`);
    const o = this.offer || {};
    c.ok(o.status === 200, `REQ-315: access-request/check answered HTTP ${o.status}: ${o.head}`);
    c.ok(o.json?.offered === true, `REQ-315: Request access not offered for the id-owned table: ${o.head}`);
    c.ok(Array.isArray(o.json?.destinations) && o.json.destinations.length > 0, `REQ-315: no destination named: ${o.head}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
