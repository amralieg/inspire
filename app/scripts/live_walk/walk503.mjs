// REQ-503: select use cases, Generate docs opens the dialog (documents, style, Excel columns, review), and Generate puts a file per picked document in the list.
// Demo Review of the installed App (no Discover run needed). Both viewports.
import { checks, main } from './rowwalk.mjs';
import { openDialog, assetsOf, DEMO } from './c104lib.mjs';
export const spec = {
  id: 'REQ-503', title: 'Generate docs dialog: documents, style, Excel columns, files land', needs: ['session'],
  route: (a) => (a.session ? `/#/review/${a.session}` : DEMO), // the demo is read-only (generate saves nothing): generating files needs a real session (--session)
  async steps(page, a) {
    a.assets = await assetsOf(page);
    const dialog = await openDialog(page);
    a.pages = [];
    for (let i = 0; i < 12; i += 1) {
      const p = await dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page').catch(() => null);
      if (p && !a.pages.includes(p)) a.pages.push(p);
      if (await dialog.getByRole('button', { name: /Generate \d+ files?/ }).count()) break;
      await dialog.getByRole('button', { name: /^Next/ }).click();
    }
    a.btn = await dialog.getByRole('button', { name: /Generate \d+ files?/ }).first().innerText().catch(() => '');
    await dialog.getByRole('button', { name: /Generate \d+ files?/ }).click();
    await page.getByRole('button', { name: /^Download .*\.(xlsx|pdf|pptx)/ }).first().waitFor({ timeout: 240000 });
    const n0 = Number((/Generate (\d+)/.exec(a.btn) || [])[1] || 0);
    for (let i = 0; i < 90; i += 1) { a.files = await page.getByRole('button', { name: /^Download / }).count(); if (a.files >= n0) break; await page.waitForTimeout(2000); } // every picked file, not just the first one
    console.log('STATE ' + JSON.stringify({ pages: a.pages, btn: a.btn, files: a.files }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.pages.length >= 3, `dialog pages seen: ${a.pages.join(',')}`);
    c.ok(a.pages.includes('columns'), 'no Excel columns page');
    const n = Number((/Generate (\d+)/.exec(a.btn) || [])[1] || 0);
    c.ok(n >= 1 && a.files >= n, `generate button "${a.btn}" but ${a.files} download buttons`);
    return c.failures;
  },
};
main(spec, import.meta.url);
