// REQ-091: Build page side panel filters (Apps, Dashboards, Genie, Alerts): ticking Apps lists only builds with an App; unticking restores the full list.
// Usage: (no args). The App's demo showcase carries built use cases; the first showcase whose Build page shows the filter group is used.
import { checks, main } from './rowwalk.mjs';
const ROWS = '[data-implement-rail] button:has(div.line-clamp-2)';
export const spec = {
  id: 'REQ-091', title: 'Build page: Apps filter lists only builds with an App; untick restores', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    const list = await page.evaluate(async () => { const r = await fetch('/api/showcase'); return r.ok ? (await r.json()).showcases || [] : []; });
    a.tried = [];
    for (const s of list) {
      await page.goto(`${page.url().split('#')[0]}#/demo/${s.id}/build`, { waitUntil: 'domcontentloaded' });
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(5000);
      a.tried.push(s.id);
      if (await page.locator('[data-asset-filter="app"]').count()) { a.showcase = s.id; return; }
    }
  },
  async expect(page, a = {}) {
    const c = checks();
    if (!c.ok(a.showcase, `no showcase Build page shows the filter group (tried ${(a.tried || []).length})`)) return c.failures;
    const names = async () => (await page.locator(ROWS).allInnerTexts()).map((t) => t.split('\n')[0].trim());
    const before = await names();
    c.ok(before.length > 0, 'Build list is empty before ticking');
    let narrowed = 0;
    for (const id of ['app', 'dashboard', 'genie_space', 'alert']) {
      const box = page.locator(`[data-asset-filter="${id}"]`);
      if (!(await box.count())) { c.ok(false, `filter ${id} is missing`); continue; }
      const count = Number((/(\d+)\s*$/.exec((await box.locator('xpath=ancestor::label').innerText()).trim()) || [])[1]);
      if (!count) continue;
      await box.check({ timeout: 10000 }); await page.waitForTimeout(1000);
      const ticked = await names();
      c.ok(await box.isChecked(), `${id} box not ticked`);
      c.ok(ticked.length === count, `${id}: ticked list has ${ticked.length} rows, chip says ${count}`);
      c.ok(ticked.every((n) => before.includes(n)), `${id}: ticked list holds rows not in the full list`);
      if (ticked.length < before.length) narrowed++;
      if (id === 'app' || ticked.length < before.length) await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/ticked_${id}.png` }).catch(() => {});
      await box.uncheck({ timeout: 10000 }); await page.waitForTimeout(1000);
      const after = await names();
      c.ok(JSON.stringify(after) === JSON.stringify(before), `${id}: untick did not restore the list (${before.length} before, ${after.length} after)`);
      console.log(`REQ-091 showcase=${a.showcase} filter=${id} full=${before.length} ticked=${ticked.length} chip=${count} restored=${after.length}`);
    }
    c.ok(narrowed > 0, `no filter narrowed the list on showcase ${a.showcase} (all ${before.length} builds hold every asset): the filter is not proven`);
    return c.failures;
  },
};
main(spec, import.meta.url);
