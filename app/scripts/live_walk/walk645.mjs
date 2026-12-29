// REQ-645: the Permission Required dialog never blames Inspire (no 'cannot ask for access on your behalf'); Request access is offered when a destination exists, else the copy-SQL fallback. Never presses send.
// (derived from walk311.mjs) REQ-311: Permission Required offers "Request access" (Databricks Request for Access, as the signed-in person) when the API says a destination exists, else the copy-paste GRANT block.
// Usage: --app-sp <App service principal client id> --schema <catalog.schema the App cannot read>. The dialog is opened with the product's own raisePermissions (found in the served entry chunk) for one real GRANT;
// the live /api/access-request/check answers. The walk never presses the send button: it files a request to the data owner, which is a message to another person.
import { checks, main } from './rowwalk.mjs';
import { permissionStatement } from './permissionStatements.mjs';

// Runs in the page: imports the served entry chunk (the same module instance the App uses) and calls the export that is raisePermissions.
export async function raiseInPage(sql) {
  const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
  if (!entry) return 'no entry chunk';
  const mod = await import(entry);
  const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
  if (!fn) return 'raisePermissions not found in the entry chunk';
  fn([{ principal: 'walk', statements: [sql], why: 'REQ-311 walk' }], {}, { explicit: true });
  return 'raised';
}

export const spec = {
  id: 'REQ-645', title: 'Permission Required: Request access offered or blame-free copy-SQL fallback', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    const [cat, sch] = String(a.schema).split('.');
    const sql = permissionStatement('useSchema', { cat, sch, sp: a['app-sp'] });
    a.raised = await page.evaluate(raiseInPage, sql);
    await page.waitForTimeout(6000);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    const dlg = page.getByRole('dialog');
    await c.visible(dlg, 'the Permission Required dialog did not open');
    const text = await dlg.first().innerText().catch(() => '');
    c.ok(/Permission required/i.test(text), 'the dialog is not titled Permission Required');
    const offered = await page.locator('[data-request-access]').count() > 0;
    const copy = await dlg.getByRole('button', { name: /copy/i }).count() > 0;
    c.ok(offered || copy, 'neither Request access nor a Copy of the GRANT block is offered');
    c.ok(text.includes('GRANT USE SCHEMA') || offered, 'the GRANT text is not reachable (open Advanced) and no Request access is offered');
    c.ok(!/cannot ask for access|on your behalf/i.test(text), 'the dialog still carries the blame sentence');
    const api = await page.evaluate(async (sql) => { const r = await fetch('/api/access-request/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ statements: [sql] }) }); return { status: r.status, body: await r.text() }; }, permissionStatement('useSchemaKey', { schema: a.schema, sp: a['app-sp'] }));
    c.ok(api.status === 200, `access-request/check answered ${api.status}`);
    c.ok(!/cannot ask for access|on your behalf/i.test(api.body), 'the API reason carries the blame sentence');
    console.log('REQ-645 check ' + api.body.slice(0, 200).replace(/\s+/g, ' '));
    const served = await page.evaluate(() => [...document.querySelectorAll('script[type=module]')].map((x) => x.src.split('/').pop()));
    console.log('REQ-645 served ' + served.join(','));
    c.ok(served.some((x) => /index-(B0omVahe|DCl4bUAC)\.js/.test(x)), 'served entry chunk is not a built one: ' + served.join(','));
    a.mode = offered ? 'request-access-offered' : 'copy-paste-fallback';
    console.log(`REQ-645 mode=${a.mode}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
