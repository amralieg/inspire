// REQ-812 (R04_valuemap): on an installed App the value map's hover tip stays inside the chart and no two UC tags intersect.
// Usage: --session <finished run id>. Same assertions as test/ui/req812ValueMapTipTags.ui.test.mjs, on the live page.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'R04_valuemap', title: 'Value map: tip inside the chart, tags do not overlap', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 20000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    const map = page.locator('[data-value-map]');
    if (!(await c.visible(map, 'value map [data-value-map] not shown', 30000))) return c.failures;
    await page.locator('[data-value-map] [data-map-point]').first().waitFor({ timeout: 30000 }).catch(() => {});
    const boxes = await map.locator('[data-map-label]').evaluateAll((els) => els.map((e) => { const b = e.getBBox(); return [e.dataset.mapLabel, b.x, b.y, b.x + b.width, b.y + b.height]; }));
    c.ok(boxes.length > 1, `only ${boxes.length} tags drawn`);
    const clashes = [];
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]) clashes.push(`${a[0]}/${b[0]}`); }));
    c.ok(clashes.length === 0, `tag boxes intersect: ${clashes.slice(0, 5).join(', ')}`);
    const pts = await map.locator('[data-map-point]').evaluateAll((els) => els.map((e) => [e.dataset.useCaseNo, Number(e.getAttribute('cx'))]));
    const ordered = pts.sort((a, b) => b[1] - a[1]);
    // The right-most points have the least room for a tip: check the three right-most and the left-most.
    for (const no of [...ordered.slice(0, 3), ordered[ordered.length - 1]].map((p) => p[0])) {
      await map.locator(`[data-map-point][data-use-case-no="${no}"]`).focus();
      const tip = await map.locator('svg rect[rx="6"]').first().evaluate((r) => {
        const vb = r.ownerSVGElement.viewBox.baseVal, t = r.parentNode.querySelector('text').getBBox();
        const x = Number(r.getAttribute('x')), w = Number(r.getAttribute('width')), y = Number(r.getAttribute('y')), h = Number(r.getAttribute('height'));
        return { x, y, w, h, textW: t.width, right: x + w, W: vb.width, H: vb.height };
      }).catch(() => null);
      if (!c.ok(tip, `no tip shown for ${no}`)) continue;
      c.ok(tip.w >= tip.textW, `tip of ${no} (${tip.w}) narrower than its text (${tip.textW})`);
      c.ok(tip.x >= 0 && tip.right <= tip.W && tip.y >= 0 && tip.y + tip.h <= tip.H, `tip of ${no} outside the chart: ${JSON.stringify(tip)}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
