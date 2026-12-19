// REQ-1225: the value map keeps its decided behaviour after the value-map change: results#15 every point has a hit area of at least 24 px, W65 every point names its domain and score in its label.
// Usage: --session <finished run id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1225', title: 'Value map points: 24 px hit area (results#15) and a text label naming the domain (W65)', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 20000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-value-map]'), 'value map [data-value-map] not shown', 45000))) return c.failures;
    const pts = await page.locator('[data-value-map] [data-map-point]').evaluateAll((l) => l.map((e) => { const b = e.getBoundingClientRect(); return { w: b.width, h: b.height, label: e.getAttribute('aria-label') || '', role: e.getAttribute('role'), tab: e.getAttribute('tabindex') }; }));
    c.ok(pts.length > 0, 'no value map points drawn');
    const small = pts.filter((p) => p.w < 23.5 || p.h < 23.5).length;
    c.ok(small === 0, `${small} of ${pts.length} points have a hit area under 24 px`);
    const noDomain = pts.filter((p) => !/domain \S+/.test(p.label) || !/score \d/.test(p.label)).length;
    c.ok(noDomain === 0, `${noDomain} of ${pts.length} points do not name domain and score in their label`);
    c.ok(pts.every((p) => p.role === 'button' && p.tab === '0'), 'a point is not a focusable button');
    console.log(`REQ-1225 points ${pts.length} minHit ${Math.min(...pts.map((p) => Math.min(p.w, p.h))).toFixed(1)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
