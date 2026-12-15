// C70-DOCS-WSLIST-404: Review (Overview, Documents) lists the run folder through GET /api/workspace/list and no call answers 4xx.
// Usage: --session <run id with saved documents>. Steps: open Review, Overview tab, then the Documents tab; every /api/workspace/list answer is recorded.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'C70-DOCS-WSLIST-404', title: 'Docs flow: workspace list loads, no 4xx', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    a.lists = [];
    page.on('response', (r) => { const u = new URL(r.url()); if (u.pathname === '/api/workspace/list') a.lists.push(`${r.status()} ${decodeURIComponent(u.searchParams.get('path') || '')}`); });
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click();
    await page.waitForTimeout(6000);
    a.tabs = [];
    for (const name of [/^Doc/, /^Files/, /^Artifacts/]) {
      const t = page.getByRole('tab', { name }).first();
      if (await t.count()) { a.tabs.push(String(name)); await t.click().catch(() => {}); await page.waitForTimeout(6000); }
    }
    a.reload = true; await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(8000);
  },
  async expect(page, a) {
    const c = checks();
    c.ok((a.lists || []).length > 0, 'no /api/workspace/list request was made: the Docs flow never listed the run folder');
    c.ok(!(a.lists || []).some((r) => /^4\d\d /.test(r)), `workspace list answered 4xx: ${(a.lists || []).join(' | ')}`);
    c.ok((a.lists || []).some((r) => r.startsWith('200')), `no workspace list answered 200: ${(a.lists || []).join(' | ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
