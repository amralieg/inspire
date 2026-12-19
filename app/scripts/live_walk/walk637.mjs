// REQ-637 and REQ-638: Classify shows Included and Excluded side by side (items move both ways, select all / deselect all per list), every excluded item says why,
// and moving one left-out schema moves only it. Usage: --catalog <catalog to tick>. One row per id: the spec id is REQ-637; REQ-638 shots come from walk638.mjs.
import { checks, main } from './rowwalk.mjs';
import { reach } from './wk58lib.mjs';
const items = (page, side) => page.locator(`[data-tree-list="${side}"] [data-tree-item]`);
const count = (page, side) => items(page, side).count();
export const spec = {
  id: 'REQ-637', title: 'Classify: Included and Excluded side by side, items move both ways', needs: ['catalog'],
  route: () => '/#/home',
  async steps(page, a) {
    const d = await reach(page, a, 'tree');
    a.d = d;
    a.before = { in: await count(page, 'in'), out: await count(page, 'out') };
    a.boxes = await page.evaluate(() => { const r = (s) => { const e = document.querySelector(`[data-tree-list="${s}"]`); const b = e && e.getBoundingClientRect(); return b && { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width) }; }; return { in: r('in'), out: r('out') }; });
    a.totalsBefore = (await d.locator('[data-tree-totals]').innerText()).trim();
    // Move one Included item out and back (button and checkbox), and select all / deselect all on the Included list.
    const inRows = items(page, 'in');
    if (a.before.in > 0) {
      const all = await inRows.evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')));
      const fqn = all.find((f) => f.split('.').length === 2) || all[0]; // a schema, so the move is one visible row each way
      a.moved = fqn;
      await d.locator(`[data-tree-list="in"] input[aria-label="Select ${fqn}"]`).check();
      await d.getByRole('button', { name: 'Exclude selected' }).click();
      await page.waitForTimeout(400);
      a.afterOut = { inCount: await count(page, 'in'), outCount: await count(page, 'out'), inOut: (await d.locator(`[data-tree-list="out"] [data-tree-item="${fqn}"]`).count()) };
      await d.locator(`[data-tree-list="out"] input[aria-label="Select ${fqn}"]`).check();
      await d.getByRole('button', { name: 'Include selected' }).click();
      await page.waitForTimeout(400);
      a.afterBack = { inCount: await count(page, 'in'), outCount: await count(page, 'out'), inIn: (await d.locator(`[data-tree-list="in"] [data-tree-item="${fqn}"]`).count()) };
    }
    await d.locator('[data-tree-list="in"]').getByRole('button', { name: 'Select all', exact: true }).click();
    a.selAll = await d.locator('[data-tree-list="in"] input[type=checkbox]:checked').count();
    a.selAllOf = await d.locator('[data-tree-list="in"] input[type=checkbox]').count();
    await d.locator('[data-tree-list="in"]').getByRole('button', { name: 'Deselect all', exact: true }).click();
    a.deselAll = await d.locator('[data-tree-list="in"] input[type=checkbox]:checked').count();
    await d.locator('[data-tree-list="in"]').scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(500);
  },
  async expect(page, a) {
    const c = checks();
    console.log('R637', JSON.stringify({ served: a.served, before: a.before, boxes: a.boxes, totals: a.totalsBefore, moved: a.moved, afterOut: a.afterOut, afterBack: a.afterBack, selAll: a.selAll, selAllOf: a.selAllOf, deselAll: a.deselAll }));
    const { in: i, out: o } = a.boxes || {};
    c.ok(i && o && o.x > i.x + 100 && Math.abs(o.y - i.y) < 40, `lists not side by side: ${JSON.stringify(a.boxes)}`);
    c.ok(a.before.in > 0, 'Included is empty');
    if (a.moved) {
      c.ok(a.afterOut.inOut === 1 && a.afterOut.inCount < a.before.in, `exclude did not move the item: ${JSON.stringify(a.afterOut)}`);
      c.ok(a.afterBack.inIn === 1 && a.afterBack.inCount === a.before.in && a.afterBack.outCount === a.before.out, `include did not move it back: ${JSON.stringify(a.afterBack)}`);
    }
    c.ok(a.selAll > 0 && a.selAll === a.selAllOf, `Select all ticked ${a.selAll} of ${a.selAllOf}`);
    c.ok(a.deselAll === 0, `Deselect all left ${a.deselAll} ticked`);
    return c.failures;
  },
};
main(spec, import.meta.url);
