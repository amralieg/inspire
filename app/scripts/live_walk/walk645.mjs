// REQ-645: Request access never blames the person. On the installed build, POST /api/access-request/check (nothing is sent to anyone) for a GRANT the App lacks answers
// either offered:true with destinations (a real Unity Catalog request goes to the data owner) or offered:false with the neutral no-destination reason; neither carries
// "cannot ask for access on your behalf". The Launch page is opened too and its whole text is read for the same sentence. The Request access button is never pressed: it would message a data owner.
// Usage: --table catalog.schema.table --grantee <App service principal application id>
import { checks, main } from './rowwalk.mjs';
export const BLAME = /cannot ask for access on your behalf|ask the data owner to grant it/i;
let seen = null;
export const spec = {
  id: 'REQ-645', title: 'Request access names no blame: real request when a destination exists, neutral fallback otherwise', needs: ['table', 'grantee'],
  route: () => '/#/launch',
  async steps(page, a) {
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(3000);
    seen = await page.evaluate(async ({ table, grantee }) => {
      const r = await fetch('/api/access-request/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ statements: [`GRANT SELECT ON TABLE ${table} TO \`${grantee}\``] }) });
      const t = await r.text(); let d = {}; try { d = JSON.parse(t); } catch { /* text */ } return { status: r.status, d, body: t.slice(0, 600), page: document.body.innerText.replace(/\s+/g, ' ') };
    }, { table: a.table, grantee: a.grantee });
    console.log('REQ-645 check', seen.status, seen.body);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(!!seen, 'no probe');
    if (!seen) return c.failures;
    c.ok(seen.status === 200, `access-request check answered ${seen.status}: ${seen.body}`);
    c.ok(!BLAME.test(seen.body), `the check answer carries the blame sentence: ${seen.body}`);
    c.ok(!BLAME.test(seen.page), 'the page text carries the blame sentence');
    c.ok(seen.d.offered === true ? (seen.d.destinations || []).length > 0 : /Databricks admin/i.test(String(seen.d.reason || '')), `neither a destination nor the neutral reason: ${seen.body}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
