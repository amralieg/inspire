// REQ-812 (walk812d): the value map on a crowded run. Extends the walk812 spec with the three checks walk800c R04 failed:
// bubble area proportional to value, no two UC tag boxes intersect, and every tooltip stays inside the chart and the viewport (right edge included).
// Usage: --session <finished run id with many valued use cases>.
import { checks, main } from './rowwalk.mjs';
import { spec as base } from './walk812.mjs';

const AMOUNT = /([\d.,]+)\s*([KMB]?)\s+a year/i;
const MULT = { '': 1, K: 1e3, M: 1e6, B: 1e9 };

export const spec = {
  ...base,
  id: 'REQ-812', title: 'Value map: bubble area proportional to value, no tag overlap, tooltips inside the viewport',
  async expect(page, a) {
    const failures = await base.expect(page, a);
    const c = checks();
    c.failures.push(...failures);
    const map = page.locator('[data-value-map]').first();
    const points = map.locator('[data-map-point]');
    const n = await points.count();
    c.ok(n >= 2, `expected at least 2 map points, found ${n}`);
    const bubbles = await map.evaluate((m) => [...m.querySelectorAll('[data-map-bubble]')].map((b) => ({ no: b.getAttribute('data-map-bubble'), r: +b.getAttribute('r') })));
    const labels = await map.evaluate((m) => [...m.querySelectorAll('[data-map-point]')].map((p) => ({ no: p.getAttribute('data-use-case-no'), label: p.getAttribute('aria-label') || '' })));
    const amountOf = Object.fromEntries(labels.map((l) => { const m = AMOUNT.exec(l.label.replace(/^[^,]*,/, '')); return [l.no, m ? Number(m[1].replace(/,/g, '')) * MULT[m[2].toUpperCase()] : null]; }));
    const valued = bubbles.filter((b) => amountOf[b.no] > 0 && b.r > 0);
    c.ok(valued.length >= 2, `expected at least 2 valued bubbles, found ${valued.length}`);
    const ks = valued.map((b) => (b.r * b.r) / amountOf[b.no]).sort((x, y) => x - y);
    const k = ks[Math.floor(ks.length / 2)] || 1;
    const off = valued.filter((b) => Math.abs((b.r * b.r) / amountOf[b.no] / k - 1) > 0.15).map((b) => b.no);
    c.ok(off.length === 0, `area not proportional to value for ${off.length} of ${valued.length} bubbles: ${off.slice(0, 6).join(' ')}`);
    const overlaps = await map.evaluate((m) => {
      const t = [...m.querySelectorAll('[data-map-label]')].map((e) => ({ id: e.textContent, r: e.getBoundingClientRect() }));
      const out = [];
      t.forEach((x, i) => t.slice(i + 1).forEach((y) => { if (x.r.left < y.r.right && y.r.left < x.r.right && x.r.top < y.r.bottom && y.r.top < x.r.bottom) out.push(`${x.id}/${y.id}`); }));
      return out;
    });
    c.ok(overlaps.length === 0, `overlapping tag boxes (${overlaps.length}): ${overlaps.slice(0, 6).join(' ')}`);
    const outside = [];
    for (let i = 0; i < n; i++) {
      await page.mouse.move(2, 2);
      await points.nth(i).hover({ force: true, timeout: 5000 }).catch(() => {});
      const o = await map.evaluate((m) => {
        const s = m.querySelector('svg').getBoundingClientRect();
        const g = [...m.querySelectorAll('svg > g')].pop();
        const rect = g && g.matches('[pointer-events="none"]') && g.querySelector('rect'), text = g && g.querySelector('text');
        if (!rect || !text) return null;
        return [rect, text].map((e) => { const b = e.getBoundingClientRect(); return Math.max(s.left - b.left, b.right - s.right, s.top - b.top, b.bottom - s.bottom, b.right - window.innerWidth, -b.left, 0); });
      });
      const no = labels[i]?.no;
      if (!o) outside.push(`${no}: no tooltip`);
      else if (Math.max(...o) > 0.5) outside.push(`${no}: ${Math.round(Math.max(...o))}px outside`);
    }
    c.ok(outside.length === 0, `tooltips outside the chart or viewport (${outside.length} of ${n}): ${outside.slice(0, 5).join('; ')}`);
    await page.mouse.move(2, 2);
    return c.failures;
  },
};
main(spec, import.meta.url);
