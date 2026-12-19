// REQ-462: "show me the list of columns in the generated Excel": the Generate docs > Excel columns step lists every column (grouped); prints the list.
import { checks, main } from './rowwalk.mjs';
import { openDialog, toColumns, assetsOf, DEMO } from './c104lib.mjs';
export const spec = {
  id: 'REQ-462', title: 'Excel columns step lists every Excel column, grouped', route: () => DEMO,
  async steps(page, a) {
    a.assets = await assetsOf(page);
    const dialog = await openDialog(page); await toColumns(dialog);
    a.groups = await dialog.locator('[data-doc-group]').count();
    a.cols = await dialog.locator('[data-doc-column]').evaluateAll((l) => l.map((x) => (x.getAttribute('aria-label') || x.innerText || x.getAttribute('data-doc-column')).trim().slice(0, 50)));
    console.log('STATE ' + JSON.stringify({ groups: a.groups, count: a.cols.length, cols: a.cols }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.groups >= 3, `groups=${a.groups}`);
    c.ok((a.cols || []).length >= 30, `columns listed=${(a.cols || []).length}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
