// REQ-AUD-03: discovery on a matrix cell (catalog only the deployer reads, RLS/CLS table, inaccessible table) never ends in a silent empty: a Request Access button or a named reason shows for each unreadable table, and customer tables are untouched.
// Usage: --session <run id> --unreadable <full table name of the inaccessible table> (Monitor of that run).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-AUD-03', title: 'Unreadable table: Request Access or a named reason, never silent empty', needs: ['session', 'unreadable'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const body = await page.locator('body').innerText();
    c.ok(body.trim().length > 80, 'Monitor page is empty');
    const req = page.getByRole('button', { name: /^Request Access$/ });
    const named = body.includes(a.unreadable);
    c.ok(named, `the unreadable table ${a.unreadable} is not named on the page (silent empty)`);
    c.ok((await req.count()) > 0 || /cannot read|could not read|no access|not readable/i.test(body), 'neither a Request Access button nor a named reason is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
