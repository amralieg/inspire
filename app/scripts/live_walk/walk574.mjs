// REQ-574: on the results overview each use case with documents lists its own files by name, the infographic among them, with View and Download.
// Usage: --session <finished run id with generated documents>. Clicks View and Download on the first listed file of the first use case.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-574', title: 'Each use case lists its own files incl. infographic with View and Download', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 20000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-doc-use-case]'), 'no use case row with documents on the overview', 40000))) return c.failures;
    const rows = await page.locator('[data-doc-use-case]').evaluateAll((l) => l.map((e) => ({ id: e.getAttribute('data-doc-use-case'),
      files: [...e.querySelectorAll('[data-doc-file]')].map((f) => f.getAttribute('data-doc-file')) })));
    c.ok(rows.length > 0, 'no use case rows');
    for (const r of rows) c.ok(r.files.length > 0, `use case ${r.id} lists no files`);
    c.ok(rows.some((r) => r.files.some((n) => /infograph/i.test(n))), 'no use case lists its infographic');
    console.log('ROWS', JSON.stringify(rows));
    const first = page.locator('[data-doc-use-case] [data-doc-file]').first();
    const view = first.getByRole('button', { name: /^View/ });
    if (await view.count()) { await view.click(); await page.waitForTimeout(3000); c.ok(await page.locator('[role=dialog], iframe, embed, object, img[src^=blob]').count() > 0, 'View opened nothing'); await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
    else c.ok(false, 'first file has no View button (a pdf may be view-only elsewhere)');
    const dl = first.getByRole('button', { name: /^Download/ });
    if (await c.visible(dl, 'first file has no Download button', 5000)) {
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }).catch(() => null), dl.click()]);
      c.ok(!!d, 'Download produced no file');
      if (d) { const p = await d.path().catch(() => null); const fs = await import('node:fs'); c.ok(p && fs.statSync(p).size > 100, 'downloaded file is empty'); console.log('DOWNLOADED', d.suggestedFilename()); }
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
