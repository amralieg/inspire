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
    const box = page.locator('[data-asset-filter="app"]');
    const names = async () => (await page.locator(ROWS).allInnerTexts()).map((t) => t.split('\n')[0].trim());
    const label = (await box.locator('xpath=ancestor::label').innerText()).trim();
    const count = Number((/(\d+)\s*$/.exec(label) || [])[1]);
    const before = await names();
    c.ok(before.length > 0, 'Build list is empty before ticking');
    c.ok(await box.isEnabled(), 'Apps filter is disabled');
    await box.check({ timeout: 10000 }); await page.waitForTimeout(1000);
    const ticked = await names();
    c.ok(await box.isChecked(), 'Apps box not ticked');
    c.ok(ticked.length === count, `ticked list has ${ticked.length} rows, Apps chip says ${count}`);
    c.ok(ticked.every((n) => before.includes(n)), 'ticked list holds rows not in the full list');
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/ticked.png` }).catch(() => {});
    await box.uncheck({ timeout: 10000 }); await page.waitForTimeout(1000);
    const after = await names();
    c.ok(JSON.stringify(after) === JSON.stringify(before), `untick did not restore the list (${before.length} before, ${after.length} after)`);
    console.log(`REQ-091 showcase=${a.showcase} full=${before.length} ticked=${ticked.length} chip=${count} restored=${after.length}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
