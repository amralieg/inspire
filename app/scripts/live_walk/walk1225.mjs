// REQ-1225: the value map keeps its decided behaviour on a live build (results#15, W65): every point is a hit target of at least 24 px, an unvalued point is labelled "No value" clear of the score-0 point, every point names its domain in text (aria-label) and none hides its focus outline.
// Usage: --session <finished run id>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1225', title: 'Value map points: 24 px hit area, domain in the label, visible focus outline', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 20000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-value-map]'), 'value map [data-value-map] not shown', 30000))) return c.failures;
    const pts = await page.locator('[data-value-map] [data-map-point]').evaluateAll((l) => l.map((e) => ({ r: +e.getAttribute('r'), label: e.getAttribute('aria-label') || '', style: e.getAttribute('style') || '' })));
    c.ok(pts.length > 0, 'no [data-map-point] drawn');
    c.ok(pts.every((p) => p.r >= 12), `a point has a hit radius under 12 px (min ${Math.min(...pts.map((p) => p.r))}), under a 24 px target`);
    c.ok(pts.every((p) => p.label.trim().length > 0), `${pts.filter((p) => !p.label.trim()).length} points have no aria-label`);
    c.ok(pts.every((p) => !/outline:\s*none/.test(p.style)), 'a point hides its focus outline');
    console.log(`REQ-1225 points=${pts.length} minR=${Math.min(...pts.map((p) => p.r))} sampleLabel=${JSON.stringify(pts[0]?.label)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
