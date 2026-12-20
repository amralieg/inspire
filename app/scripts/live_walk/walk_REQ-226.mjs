// REQ-226: the Permission Required entry for the audience group names who receives the grant ("These commands give <group> read access ... with each person's own access.") and the App identity, in the Build wizard's Permission Required dialog.
// Usage: --route '/#/...' of the screen that shows Permission Required (default #/start); the row FAILs when the dialog is not reachable, with the page text seen.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-226', title: 'Permission Required copy names who receives the grant', needs: [],
  route: (a) => a.route || '/#/start',
  async steps() {},
  async expect(page) {
    const c = checks();
    const dlg = page.getByText(/Permission Required/i);
    if (await c.visible(dlg, 'no Permission Required entry on this screen', 20000)) {
      const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
      c.ok(/These commands give .+ read access/.test(t), 'copy does not read "These commands give <group> read access"');
      c.ok(!/opens this App/.test(t) && !/Ask your workspace admin to run them/.test(t), 'old copy "opens this App" / "Ask your workspace admin" still shown');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
