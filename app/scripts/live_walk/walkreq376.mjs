// REQ-376: in the Link dialog each column pair is added at once on Link (no Done / Add link step), several pairs in a row, all kept after Close.
// Usage: [--tables cat.sch.t1,cat.sch.t2]; the two tables must have columns to pair (default fixture: orders.customer_id/amount/order_id, customers.customer_id/full_name/city).
import { checks, main } from './rowwalk.mjs';
import { driveToFilters, openByHand, tablesOf } from './walk121lib.mjs';
export const PAIRS = [['customer_id', 'customer_id'], ['amount', 'full_name'], ['order_id', 'city']]; // [orders column, customers column]
export const spec = {
  id: 'REQ-376', title: 'Link several column pairs; each is added at once, no Done step', needs: [],
  route: () => '/#/home',
  async steps(page, a) { await driveToFilters(page, a); await openByHand(page); await page.locator('[data-relationships]').waitFor({ timeout: 30000 }); },
  async expect(page, a) {
    const c = checks(); const [t1, t2] = tablesOf(a).map((t) => t.split('.').pop()); // customers, orders
    await page.locator('[data-list="source"]').getByRole('button', { name: t2, exact: true }).click();
    await page.locator('[data-list="target"]').getByRole('button', { name: t1, exact: true }).click();
    await page.getByRole('button', { name: 'Link', exact: true }).first().click();
    const dialog = page.locator('[data-link-dialog]');
    if (!(await c.visible(dialog.getByRole('list', { name: `Columns of ${t2}` }), 'dialog column list not shown', 30000))) return c.failures;
    c.ok((await dialog.getByRole('button', { name: 'Done', exact: true }).count()) === 0, 'a Done step exists');
    c.ok((await dialog.getByRole('button', { name: 'Add link', exact: true }).count()) === 0, 'an Add link step exists');
    const link = dialog.getByRole('button', { name: 'Link', exact: true });
    const added = [];
    for (const [l, r] of PAIRS) {
      await dialog.getByRole('list', { name: `Columns of ${t2}` }).getByRole('button', { name: l, exact: true }).click();
      await dialog.getByRole('list', { name: `Columns of ${t1}` }).getByRole('button', { name: r, exact: true }).click();
      await link.click();
      const key = `${t2}.${l} → ${t1}.${r}`; added.push(key);
      c.ok((await dialog.locator(`[data-dialog-link="${key}"]`).count()) === 1, `pair ${key} not shown in the dialog at once`);
      c.ok((await page.locator(`[data-relationship="${key}"]`).count()) === 1, `pair ${key} not kept at once`);
    }
    await dialog.getByRole('button', { name: 'Close', exact: true }).click();
    for (const key of added) c.ok((await page.locator(`[data-relationship="${key}"]`).count()) === 1, `pair ${key} lost after Close`);
    return c.failures;
  },
};
main(spec, import.meta.url);
