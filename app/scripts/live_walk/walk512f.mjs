// REQ-512f: on the Review list, the first click on the Docs column head lists the use cases with documents made first (rows without docs last); the second click reverses them.
// Usage: --session <run id> (a run with at least one use case whose docs were generated and one without).
import { checks, main } from './rowwalk.mjs';
const flags = (page) => page.locator('[data-use-case-row]').evaluateAll((rows) => rows.map((r) => !!r.querySelector('[data-docs-made]')));
// true when every docs-made row comes before every row without docs (dir 'first') or after (dir 'last')
export const ordered = (f, dir) => { const i = f.indexOf(dir === 'first' ? false : true); return i < 0 || !f.slice(i).includes(dir === 'first'); };
export const spec = {
  id: 'REQ-512f', title: 'Docs column head sorts docs-made rows first, second click reverses', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page) {
    const c = checks();
    const head = page.locator('[data-sort-head="docs"]');
    if (!await c.visible(head, 'Docs column head is not shown')) return c.failures;
    const before = await flags(page);
    c.ok(before.includes(true) && before.includes(false), `need a run with both docs-made and no-docs rows (rows=${before.length}, made=${before.filter(Boolean).length})`);
    await head.first().click(); await page.waitForTimeout(800);
    const first = await flags(page);
    c.ok(ordered(first, 'first'), `first click: a row without docs is above a docs-made row (${first.map(Number).join('')})`);
    c.ok(first.length === before.length, 'first click changed the number of rows');
    await head.first().click(); await page.waitForTimeout(800);
    const second = await flags(page);
    c.ok(ordered(second, 'last'), `second click: a docs-made row is below a row without docs (${second.map(Number).join('')})`);
    return c.failures;
  },
};
main(spec, import.meta.url);
