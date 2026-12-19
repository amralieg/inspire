// REQ-779 value box = Inspire score box in size and shape on the use cases page; REQ-780 no ROI box on the use cases page.
// Usage: --session <id>. Measures the rendered boxes (width, height, radius, border, top edge) of every use case row; records the row count and the first value text for a SQL compare.
import { checks, main } from './rowwalk.mjs';
const px = (n) => Math.round(n * 10) / 10;
export const spec = {
  id: 'REQ-779', title: 'Value box matches the Inspire score box in size and shape; no ROI box (REQ-780)', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ state: 'visible', timeout: 90000 });
    await page.waitForTimeout(3000);
    this.m = await page.evaluate(() => {
      const shape = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return { w: r.width, h: r.height, top: r.top, radius: s.borderTopLeftRadius, bw: s.borderTopWidth }; };
      const rows = [...document.querySelectorAll('[data-value-box]')].map((v) => {
        const row = v.closest('div,li,article'); let p = v; let s = null;
        for (let i = 0; i < 8 && p && !s; i++) { p = p.parentElement; s = p && p.querySelector('[data-score-box]'); }
        return { v: shape(v), s: s ? shape(s) : null, vtext: v.innerText.replace(/\s+/g, ' ').slice(0, 60), stext: s ? s.innerText.replace(/\s+/g, ' ').slice(0, 30) : null, state: v.getAttribute('data-value-box-state') };
      });
      const body = document.body.innerText;
      return { rows, roiText: (body.match(/\bROI\b|Expected ROI|Return on investment/gi) || []).length, roiEls: document.querySelectorAll('[data-roi],[data-roi-box],[data-testid*=roi i]').length, ucChecks: document.querySelectorAll('input[aria-label^="Select "],[role=checkbox][aria-label^="Select "]').length };
    });
  },
  async expect() {
    const c = checks(); const m = this.m;
    c.ok(m.rows.length > 0, 'no value box on the page');
    const bad = m.rows.filter((r) => !r.s || ['w', 'h', 'top'].some((k) => Math.abs(r.v[k] - r.s[k]) > 0.6) || r.v.radius !== r.s.radius || r.v.bw !== r.s.bw);
    c.ok(!bad.length, `REQ-779 ${bad.length} of ${m.rows.length} rows differ: ${JSON.stringify(bad.slice(0, 2))}`);
    c.ok(m.roiText === 0 && m.roiEls === 0, `REQ-780 ROI present: text hits ${m.roiText}, elements ${m.roiEls}`);
    console.log('EVIDENCE', JSON.stringify({ rows: m.rows.length, ucChecks: m.ucChecks, first: m.rows[0], roiText: m.roiText, roiEls: m.roiEls }));
    return c.failures;
  },
};
main(spec, import.meta.url);
