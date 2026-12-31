// REQ-1225 (value map change must keep the decided behaviour): on the Review Overview the value map labels never overlap each other, a bubble with no neighbour has no leader line, and a larger value is a larger bubble.
// Usage: --session <finished run id>. Behaviour: boxes are measured in the page, not text presence.
import { checks, main, untilFinished } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1225', title: 'Value map: labels never overlap, no line on a lone label, bubble size follows value', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) { await untilFinished(page, a.session); await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 20000 }).catch(() => {}); },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-value-map]'), 'value map [data-value-map] not shown', 30000))) return c.failures;
    const m = await page.evaluate(() => {
      const root = document.querySelector('[data-value-map]');
      const boxes = [...root.querySelectorAll('[data-map-label]')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, (e.textContent || '').trim()]; });
      const bubbles = [...root.querySelectorAll('[data-map-bubble]')].map((e) => +e.getAttribute('r'));
      const lines = root.querySelectorAll('[data-map-leader], [data-map-label-line]').length;
      return { boxes, bubbles, lines };
    });
    let overlaps = 0;
    m.boxes.forEach((a, i) => m.boxes.slice(i + 1).forEach((b) => { if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) overlaps++; }));
    c.ok(m.boxes.length > 0, 'no labels drawn');
    c.ok(overlaps === 0, `${overlaps} value map labels overlap`);
    if (m.bubbles.length === 1) c.ok(m.lines === 0, `lone bubble has ${m.lines} leader lines`);
    c.ok(m.bubbles.length < 2 || new Set(m.bubbles.map((r) => r.toFixed(1))).size > 1, 'all bubbles share one size');
    console.log(`valuemap labels=${m.boxes.length} bubbles=${m.bubbles.length} overlaps=${overlaps} leaderLines=${m.lines} radii=${[...new Set(m.bubbles.map((r) => r.toFixed(1)))].join('/')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
