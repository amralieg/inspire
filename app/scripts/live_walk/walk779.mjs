// REQ-779 (Amr): "the value box in the use cases page Must perfectly aligne in size and shape to the inspire score". Row check on the installed build: first use case row, value box vs score box rect, radius and border; one top edge.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-779', title: 'Value box matches the Inspire score box in size and shape', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForSelector('[data-value-box]', { timeout: 120000 });
    await page.waitForTimeout(2000);
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.getAttribute('src')).filter((u) => /assets\//.test(u || '')));
    console.log(`ASSETS ${a.assets.join(' ')}`);
    a.geo = await page.evaluate(() => {
      const vis = (e) => e.getBoundingClientRect().width > 0;
      const g = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, top: Math.round(r.top * 10) / 10, radius: cs.borderTopLeftRadius, border: cs.borderTopWidth }; };
      const out = [];
      for (const s of [...document.querySelectorAll('[data-score-box]')].filter(vis).slice(0, 5)) {
        let cell = s; // the score box sits in a wrapper inside its grid cell; climb to the ancestor whose next sibling (the value cell) holds the value box (UseCaseRow.jsx)
        while (cell && !cell.nextElementSibling?.querySelector('[data-value-box]')) cell = cell.parentElement;
        const v = [...(cell?.nextElementSibling?.querySelectorAll('[data-value-box]') || [])].find(vis);
        if (v) out.push({ score: g(s), value: g(v) });
      }
      return out;
    });
    console.log(`GEO ${JSON.stringify(a.geo)}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.geo?.length > 0, 'no row with both a score box and a value box');
    for (const [i, p] of (a.geo || []).entries()) for (const k of ['w', 'h', 'top', 'radius', 'border']) c.ok(p.score[k] === p.value[k], `row ${i} ${k}: score ${p.score[k]} vs value ${p.value[k]}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
