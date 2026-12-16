// C66-DOCS-EXPORT404: after Discover business A twice, the Documents of run 1 still list and download (no 404).
// Usage: --session <run 1 id, saved documents, second run of the same business already done>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'C66-DOCS-EXPORT404', title: 'Documents of run 1 survive a second Discover of the same business', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click();
    a.dl = [];
    page.on('response', (r) => { if (/docs|export|download/i.test(new URL(r.url()).pathname)) a.dl.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    const open = page.getByRole('button', { name: /^(View|Download|Open)/ }).first();
    if (await open.count()) { await open.click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(5000); }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(await page.getByRole('button', { name: /^(View|Download|Open)/ }).count() > 0, 'run 1 lists no saved document to view or download');
    c.ok(!(a.dl || []).some((r) => r.startsWith('404')), `a documents route answered 404: ${(a.dl || []).join(', ')}`);
    c.ok((a.dl || []).some((r) => r.startsWith('200')), 'no documents route answered 200');
    return c.failures;
  },
};
main(spec, import.meta.url);
