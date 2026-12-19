// REQ-1225 (wb11): the value map on a finished run's Overview. Every point is a hit area of at least 24 px, the "No value" axis label (when any point is unvalued) sits clear of the score-0 point, each point names its domain in text, and the number of points equals the run's use-case count from SQL.
// Usage: --session <finished run id> --ucs <use-case count read by SQL>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1225', title: 'Value map: points >= 24 px, No value label clear, one point per use case (SQL count)', needs: ['session', 'ucs'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 20000 }).catch(() => {}); },
  async expect(page, a) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-value-map]'), 'value map [data-value-map] not shown', 30000))) return c.failures;
    const pts = await page.locator('[data-value-map] [data-map-point]').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, cx: r.left + r.width / 2, valued: e.getAttribute('data-valued') }; }));
    c.ok(pts.length === Number(a.ucs), `points on the map ${pts.length} != use cases in SQL ${a.ucs}`);
    c.ok(pts.every((p) => p.w >= 24 && p.h >= 24), `a point is under 24 px: min ${Math.min(...pts.map((p) => Math.min(p.w, p.h))).toFixed(1)}`);
    const unvalued = pts.filter((p) => p.valued === 'false');
    if (unvalued.length) {
      const lab = await page.locator('[data-value-map] svg text', { hasText: /^No value$/ }).first().boundingBox().catch(() => null);
      if (c.ok(lab, 'No value label missing although points are unvalued')) c.ok(lab.x + lab.width <= Math.min(...unvalued.map((p) => p.cx - p.w / 2)) + 0.5, 'No value label overlaps the unvalued points');
    }
    const named = await page.locator('[data-value-map] [data-map-point]').evaluateAll((l) => l.filter((e) => !((e.getAttribute('aria-label') || '') + (e.querySelector('title')?.textContent || '')).trim()).length);
    c.ok(named === 0, `${named} points carry no text name`);
    console.log(`REQ-1225 points=${pts.length} sql=${a.ucs} unvalued=${unvalued.length}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
