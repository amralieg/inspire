// REQ-597 (A9, SEC-01): the Permission Required dialog names the App by its name (never a bare id) and lists the grants grouped by schema
// (catalog and schema grants once, one line per table under the schema), with the SQL unchanged below. Read-only: opens Launch, ticks a
// catalog the App can read only in part (or cannot read), opens the dialog, never starts a run.
// Usage: [--catalog C (a catalog go/inspire cannot read in whole; default: the first one the page flags)]
import { checks, main } from './rowwalk.mjs';
import { spec as base } from './walk313.mjs';
export const spec = {
  id: 'REQ-597', title: 'Permission Required: App named, grants grouped by schema', needs: [],
  route: base.route,
  steps: base.steps,
  async expect(page) {
    const c = checks();
    const dlg = page.locator('[data-permission-dialog]');
    c.ok(await dlg.count() === 1, `expected exactly one Permission Required dialog, found ${await dlg.count()}`);
    if (!await dlg.count()) return c.failures;
    const adv = dlg.locator('summary', { hasText: /^Advanced$/ }).first();
    if (await adv.count()) { await adv.click().catch(() => {}); await page.waitForTimeout(800); }
    const text = await dlg.innerText();
    console.log('DIALOG', text.replace(/\s+/g, ' ').slice(0, 1500));
    const heads = await dlg.locator('[data-permission-box] > div > p').allInnerTexts();
    console.log('HEADINGS', JSON.stringify(heads));
    c.ok(heads.length > 0, 'no grant heading ("For <App>") under Advanced');
    c.ok(!heads.some((h) => /[0-9a-f]{8}-[0-9a-f]{4}-/.test(h)), `a heading shows a bare id: ${heads.join(' | ')}`);
    const groups = await dlg.locator('[data-permission-groups] > li').evaluateAll((l) => l.map((e) => ({ line: e.firstChild.textContent, tables: [...e.querySelectorAll('div')].map((d) => d.textContent) })));
    console.log('GROUPS', JSON.stringify(groups));
    c.ok(groups.length > 0, 'no schema groups under the grant heading');
    for (const g of groups) c.ok(/^[^:]+: [A-Z ,]+$/.test(g.line), `group line is not "<schema>: <privileges>": ${g.line}`);
    const sql = await dlg.locator('[data-permission-statements]').allInnerTexts();
    c.ok(sql.some((s) => /GRANT /.test(s)), 'the SQL (GRANT ...) is not shown unchanged under the groups');
    const catalogLines = (sql.join('\n').match(/GRANT USE CATALOG/g) || []).length;
    c.ok(groups.length <= Math.max(1, catalogLines) * 50, 'groups are not bounded');
    return c.failures;
  },
};
main(spec, import.meta.url);
