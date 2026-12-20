// REQ-371: Relationships are two lists side by side, Source tables and Target tables (the tables picked in the UC step); the person picks one table in each, then a Link button between them.
// Usage: [--tables cat.sch.t1,cat.sch.t2]. Drives the wizard to Filters, opens "Set filters by hand".
import { checks, main } from './rowwalk.mjs';
import { driveToFilters, openByHand, tablesOf } from './walk121lib.mjs';
export const spec = {
  id: 'REQ-371', title: 'Relationships: Source and Target lists side by side, pick one table each, Link between them', needs: [],
  route: () => '/#/home',
  async steps(page, a) { await driveToFilters(page, a); await openByHand(page); await page.locator('[data-relationships]').waitFor({ timeout: 30000 }); },
  async expect(page, a) {
    const c = checks(); const [t1, t2] = tablesOf(a).map((t) => t.split('.').pop());
    const src = page.locator('[data-list="source"]'); const tgt = page.locator('[data-list="target"]');
    if (!(await c.visible(src, 'Source list [data-list=source] not shown')) || !(await c.visible(tgt, 'Target list [data-list=target] not shown'))) return c.failures;
    const link = page.getByRole('button', { name: 'Link', exact: true }).first();
    c.ok(await link.isDisabled(), 'Link is enabled before any table is picked');
    const lay = await page.evaluate(() => { const x = document.querySelector('[data-list="source"]').getBoundingClientRect(); const y = document.querySelector('[data-list="target"]').getBoundingClientRect(); return { sameRow: Math.abs(x.top - y.top) < 40, rightOf: y.left > x.left }; });
    c.ok(lay.sameRow && lay.rightOf, `lists not side by side: ${JSON.stringify(lay)}`);
    await src.getByRole('button', { name: t2, exact: true }).click(); // pick the first table as Source
    c.ok(await link.isDisabled(), 'Link enabled with only one side picked');
    c.ok(await tgt.getByRole('button', { name: t2, exact: true }).isDisabled(), 'the Source table is offered as its own Target');
    await tgt.getByRole('button', { name: t1, exact: true }).click();
    c.ok(!(await link.isDisabled()), 'Link still disabled with one table on each side');
    await link.click();
    await c.visible(page.locator('[data-link-dialog]'), 'Link did not open the column dialog');
    return c.failures;
  },
};
main(spec, import.meta.url);
