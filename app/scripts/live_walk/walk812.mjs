// REQ-812: the value map is a wave chart: dashed curved tier bands with the four tier names, bubbles sized by value, a UC label (with a leader line when moved) per bubble, readable at both screens.
// Usage: --session <finished run id>. Tier names are the shipped ones (shared/useCaseTier.mjs); the ledger text names Leaders/Major Players, see walkscripts_result.md.
import { checks, main } from './rowwalk.mjs';
// REQ-812 (walk812c): pure geometry, driven by the walk and by the dry-run test. A box is { left, top, right, bottom }.
export const overlaps = (a, b, pad = 0) => a.left < b.right - pad && b.left < a.right - pad && a.top < b.bottom - pad && b.top < a.bottom - pad;
export function tagOverlaps(boxes) { const bad = []; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (overlaps(boxes[i], boxes[j], 0.5)) bad.push([boxes[i].no, boxes[j].no]); return bad; }
export const outsideBox = (r, c, tol = 1) => r.left < c.left - tol || r.right > c.right + tol || r.top < c.top - tol || r.bottom > c.bottom + tol;
export const TIER_NAMES = ['Investigate', 'Explore', 'Plan', 'Invest'];
export const spec = {
  id: 'REQ-812', title: 'Value map wave chart: dashed tier bands, tier names, sized bubbles, labels', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 20000 }).catch(() => {}); await page.locator('[data-value-map]').first().scrollIntoViewIfNeeded({ timeout: 20000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-value-map]'), 'value map [data-value-map] not shown', 30000))) return c.failures;
    const curves = await page.locator('[data-value-map] [data-tier-curve]').evaluateAll((l) => l.map((e) => e.getAttribute('stroke-dasharray') || ''));
    c.ok(curves.length >= 3, `expected 3 tier curves, found ${curves.length}`);
    c.ok(curves.every((d) => d.trim()), 'a tier curve is not dashed');
    const text = await page.locator('[data-value-map] svg').first().textContent().catch(() => '');
    for (const n of TIER_NAMES) c.ok(text.includes(n), `tier name "${n}" missing`);
    const bubbles = await page.locator('[data-value-map] [data-map-bubble]').evaluateAll((l) => l.map((e) => +e.getAttribute('r')));
    c.ok(bubbles.length > 0, 'no bubbles drawn');
    if (bubbles.length > 1) c.ok(new Set(bubbles.map((r) => r.toFixed(1))).size > 1, 'all bubbles have one size (not sized by value)');
    const labels = await page.locator('[data-value-map] [data-map-label]').count();
    c.ok(labels === bubbles.length, `labels ${labels} != bubbles ${bubbles.length}`);
    const out = await page.locator('[data-value-map] [data-map-label]').evaluateAll((l) => { const s = l[0]?.ownerSVGElement?.getBoundingClientRect(); return l.filter((e) => { const r = e.getBoundingClientRect(); return s && (r.left < s.left - 1 || r.right > s.right + 1 || r.top < s.top - 1 || r.bottom > s.bottom + 1); }).length; });
    c.ok(out === 0, `labels outside the chart: ${out}`);
    // tag boxes (the drawn UC tags) never intersect each other
    const boxes = await page.locator('[data-value-map] [data-map-label]').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return { no: e.getAttribute('data-map-label'), left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }));
    const hit = tagOverlaps(boxes);
    c.ok(hit.length === 0, `value tag boxes intersect (${hit.length} pairs, first: ${hit.slice(0, 3).map((p) => p.join('/')).join(', ')})`);
    // every tooltip stays inside the chart box: hover each point, compare the tip rect (and its text) with the chart svg rect
    const pts = page.locator('[data-value-map] [data-map-point]');
    const n = await pts.count();
    c.ok(n > 0, 'no hoverable points to check tooltips on');
    const chart = page.locator('[data-value-map] svg').first();
    const bad = []; let tips = 0;
    for (let i = 0; i < Math.min(n, 250); i++) {
      await pts.nth(i).scrollIntoViewIfNeeded().catch(() => {});
      await page.mouse.move(0, 0); // leave the previous point so a stale tip cannot pass this one
      await pts.nth(i).hover({ force: true, timeout: 5000 }).catch(() => {});
      const g = await chart.evaluate((svg) => { const tip = [...svg.querySelectorAll('g[pointer-events="none"] > rect, g[pointer-events="none"] > text')].filter((e) => !e.hasAttribute('data-map-label')); if (!tip.length) return null; const box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; }; return { chart: box(svg), tip: tip.map(box) }; });
      const no = await pts.nth(i).getAttribute('data-use-case-no').catch(() => i);
      if (!g) { bad.push(`${no}:no tip`); continue; }
      tips++;
      const o = g.tip.find((r) => outsideBox(r, g.chart));
      if (o) bad.push(`${no}:outside by ${['left', 'top', 'right', 'bottom'].map((k) => [k, Math.round(k === 'left' || k === 'top' ? g.chart[k] - o[k] : o[k] - g.chart[k])]).filter(([, v]) => v > 1).map(([k, v]) => `${k} ${v}px`).join(' ')}`);
    }
    c.ok(tips > 0, 'hovering a point showed no tooltip');
    c.ok(bad.length === 0, `tooltips outside the chart box or missing: ${bad.length} of ${Math.min(n, 250)} (${bad.slice(0, 6).join('; ')})`);
    await page.mouse.move(0, 0);
    await page.locator('[data-value-map]').first().scrollIntoViewIfNeeded().catch(() => {}); // the row screenshot shows the chart
    return c.failures;
  },
};
main(spec, import.meta.url);
