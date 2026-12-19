// REQ-465: the Excel ID column links to the use case in the App. Generates the Excel from a finished run's Review in the real dialog, reads the saved/downloaded file's ID cells.
// The demo Review is read-only: GenerateDocsDialog refuses Generate there (onReadOnly -> refuseInDemo) and closes, so no file is ever made. The walk therefore needs a finished run (--session) and, to keep it to one file set, one use case (--uc).
// Usage: walk465.mjs q465 -- --session <finished run id> [--uc <use case title>]
import { checks, main } from './rowwalk.mjs';
import { openDialog, assetsOf, readXlsx } from './c104lib.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-465', title: 'Excel ID cell links to the use case in the App', needs: ['session'], route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    a.assets = await assetsOf(page);
    const posts = []; page.on('response', async (r) => { if (r.request().method() === 'POST' && /docs/.test(r.url())) posts.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    let dialog;
    if (a.uc) {
      await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
      await page.getByRole('checkbox', { name: `Select ${a.uc}`, exact: true }).check();
      await page.getByRole('button', { name: /^(Re-generate|Generate) docs for 1\b/ }).first().click();
      dialog = page.getByRole('dialog', { name: /Generate documents/ }); await dialog.waitFor({ timeout: 20000 });
    } else dialog = await openDialog(page);
    const dump = async (n) => console.log('DLG ' + n + ' ' + JSON.stringify((await dialog.innerText()).slice(0, 500)));
    await dump('first');
    // keep only Excel: untick the other kinds if they are ticked
    for (const k of ['PDF', 'PowerPoint', 'Word', 'Infographic']) { const cb = dialog.getByRole('checkbox', { name: new RegExp(k, 'i') }).first(); if (await cb.count() && await cb.isChecked().catch(() => false)) await cb.click().catch(() => {}); }
    for (let i = 0; i < 12; i += 1) { const g = dialog.getByRole('button', { name: /Generate \d+ files?/ }); if (await g.count()) break; await dialog.getByRole('button', { name: /^Next/ }).click(); }
    await dump('last');
    await dialog.getByRole('button', { name: /Generate \d+ files?/ }).click();
    const dl = page.getByRole('button', { name: /^Download .*\.xlsx/ }).first();
    await dl.waitFor({ timeout: 180000 });
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), dl.click()]);
    const p = await download.path(); const { readFileSync } = await import('node:fs');
    a.x = readXlsx(readFileSync(p)); a.posts = posts;
    console.log('STATE ' + JSON.stringify({ x: a.x, posts }));
  },
  async expect(page, a) {
    const c = checks(); const s = a.x?.['Use cases'] || a.x?.[a.x?.sheets?.[0]] || {};
    c.ok((s.headers || []).length >= 1 && /^id$/i.test(s.headers?.[0] || ''), `first header ${s.headers?.[0]}`);
    c.ok(s.hyperlinks > 0 || (s.formulas || []).length > 0, `ID cells: hyperlinks=${s.hyperlinks} formulas=${(s.formulas || []).length}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
