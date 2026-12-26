// REQ-795: Request access goes through the API, never opens the Databricks page for the person to do it by hand. On the installed build:
// POST /api/access-request/check (nothing is sent) says Request for Access is offered for a GRANT the person lacks, and the Try again form
// ({objects}) only re-reads access. No window opens. Usage: --table catalog.schema.table (one the walking identity can read) --grantee <App service principal application id>
import { checks, main } from './rowwalk.mjs';
import { permissionStatement } from './permissionStatements.mjs';
let seen = null;
export const spec = {
  id: 'REQ-795', title: 'Request access answers through the API and opens no Databricks page', needs: ['table', 'grantee'],
  route: () => '/',
  async steps(page, a) {
    await page.evaluate(() => { window.__opened = []; const o = window.open; window.open = (...x) => { window.__opened.push(String(x[0])); return null; }; return !!o; });
    seen = await page.evaluate(async ({ table, statement }) => {
      const post = async (path, body) => { const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); let d = {}; try { d = JSON.parse(t); } catch { /* text */ } return { status: r.status, d, head: t.slice(0, 300) }; };
      const again = await post('/api/access-request/check', { objects: [{ type: 'TABLE', full_name: table }] });
      const offer = await post('/api/access-request/check', { statements: [statement] });
      return { again, offer, opened: window.__opened };
    }, { table: a.table, statement: permissionStatement('selectTable', { table: a.table, sp: a.grantee }) });
    console.log('REQ-795 probe', JSON.stringify({ again: [seen.again.status, seen.again.head], offer: [seen.offer.status, seen.offer.head], opened: seen.opened }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(!!seen, 'no probe');
    if (!seen) return c.failures;
    c.ok(seen.again.status === 200 && Array.isArray(seen.again.d.results), `Try again form: ${seen.again.status} ${seen.again.head}`);
    c.ok(seen.again.d.results?.[0]?.readable === true, `the readable table is not reported readable: ${seen.again.head}`);
    c.ok(seen.offer.d.offered === true, `Request for Access is not offered through the API: ${seen.offer.head}`);
    c.ok(seen.offer.status === 200, `request check answered ${seen.offer.status}: ${seen.offer.head}`);
    c.ok(seen.opened.length === 0, `a page was opened: ${seen.opened.join(',')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
