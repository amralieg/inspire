// REQ-812: the value map is a wave chart: dashed curved tier bands with the four tier names, bubbles sized by value, a UC label (with a leader line when moved) per bubble, readable at both screens.
// Usage: --session <finished run id>. Tier names are the shipped ones (shared/useCaseTier.mjs); the ledger text names Leaders/Major Players, see walkscripts_result.md.
import { checks, main } from './rowwalk.mjs';
export const TIER_NAMES = ['Investigate', 'Explore', 'Plan', 'Invest'];
export const spec = {
  id: 'REQ-812', title: 'Value map wave chart: dashed tier bands, tier names, sized bubbles, labels', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 20000 }).catch(() => {}); },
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
    c.ok(out === 0, `${out} label(s) outside the chart`);
    return c.failures;
  },
};
main(spec, import.meta.url);
