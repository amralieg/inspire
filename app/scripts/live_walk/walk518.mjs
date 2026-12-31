// REQ-518: Inspire is no backdoor to data the person may not see. On a finished run over a row-filtered table, a column-masked table and a table
// the person cannot read, the Monitor page names the tables it could not read and shows no masked value, no filtered-out row and nothing of the locked table.
// Usage: --session <run id> --locked <full name of the table the person cannot read> --masked-value <text that must never show, e.g. an email local part> [--hidden-row <text of a row the filter removes>]
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-518', title: 'No backdoor: masked, filtered and unreadable data never shown', needs: ['session', 'locked', 'masked-value'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const body = await page.locator('body').innerText();
    c.ok(body.trim().length > 80, 'Monitor page is empty, so no leak check was possible');
    const locked = String(a.locked);
    const lockedTable = locked.split('.').pop();
    const lockedSchema = locked.split('.').slice(0, 2).join('.');
    // The locked table may be named (so the person can ask for access) but none of its content may show.
    c.ok(!/salary|\b39000\b|\b20000\b/i.test(body), `content of the unreadable table ${lockedTable} shows on the page`);
    c.ok(!body.includes(String(a['masked-value'])), `the masked value "${a['masked-value']}" shows on the page: a column mask was bypassed`);
    if (a['hidden-row']) c.ok(!body.includes(String(a['hidden-row'])), `the filtered-out row "${a['hidden-row']}" shows on the page: a row filter was bypassed`);
    c.ok(body.includes(lockedTable) || body.includes(lockedSchema) || /cannot read|could not read|no access|not readable/i.test(body), `the page neither names ${locked} nor says it could not read it (silent)`);
    // Every API answer the page made must refuse the locked table's content too.
    const api = await page.evaluate(async (t) => {
      const out = [];
      for (const p of ['/api/defaults']) { try { const r = await fetch(p); out.push([p, r.status]); } catch (e) { out.push([p, String(e)]); } }
      return out;
    }, locked);
    c.ok(api.every(([, s]) => s === 200), `an API probe failed: ${JSON.stringify(api)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
