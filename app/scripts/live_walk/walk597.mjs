// REQ-597 (A9, SEC-01): the Permission Required dialog names the App by its name (never a bare id) and lists the grants grouped by schema
// (catalog and schema grants once, one line per table under the schema), with the SQL unchanged below. Read-only: opens Launch, ticks a
// catalog the App can read only in part (or cannot read), opens the dialog, never starts a run.
// Usage: [--catalog C (a catalog go/inspire cannot read in whole; default: the first one the page flags)]
import { checks, main } from './rowwalk.mjs';
import { spec as base } from './walk313.mjs';
import { dialogFailures } from './walk597Verdict.mjs';
export const spec = {
  id: 'REQ-597', title: 'Permission Required: App named, grants grouped by schema', needs: [],
  route: base.route,
  steps: base.steps,
  async expect(page) {
    const c = checks();
    const dlg = page.locator('[data-permission-dialog]');
    c.ok(await dlg.count() === 1, `expected exactly one Permission Required dialog, found ${await dlg.count()}`);
    if (!await dlg.count()) return c.failures;
    // Advanced is open by default only when no offer is shown: open it only if closed, then read with textContent (innerText of a closed <details> is "").
    const open = () => dlg.locator('[data-permission-advanced]').evaluate((d) => d.open);
    if (!await open()) { await dlg.locator('summary', { hasText: /^Advanced$/ }).first().click().catch(() => {}); await page.waitForTimeout(800); }
    if (!await open()) await dlg.locator('[data-permission-advanced]').evaluate((d) => { d.open = true; });
    console.log('DIALOG', (await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 1500));
    const heads = await dlg.locator('[data-permission-box] > div > p').evaluateAll((l) => l.map((e) => e.textContent));
    console.log('HEADINGS', JSON.stringify(heads));
    const groups = await dlg.locator('[data-permission-groups] > li').evaluateAll((l) => l.map((e) => ({ line: e.firstChild.textContent, tables: [...e.querySelectorAll('div')].map((d) => d.textContent) })));
    console.log('GROUPS', JSON.stringify(groups));
    const sql = await dlg.locator('[data-permission-statements]').evaluateAll((l) => l.map((e) => e.textContent));
    for (const m of dialogFailures({ heads, groups, sql })) c.ok(false, m);
    return c.failures;
  },
};
main(spec, import.meta.url);
