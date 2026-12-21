// REQ-436: a use case card shows its value in a box the same size as the Inspire score box (verb, big amount, Per year). Usage: [--demo <showcase id>] (default kinds-retail), or --session <run id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-436', title: 'Card value box is the same size as the Inspire score box',
  route: (a) => (a.session ? `/#/review/${a.session}` : `/#/demo/${a.demo || 'kinds-retail'}/review`),
  async steps(page) {
    await page.locator('[data-value-box]').first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
    this.sizes = await page.evaluate(() => {
      const box = (e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), text: e.innerText.replace(/\s+/g, ' ').slice(0, 80) }; };
      return { value: [...document.querySelectorAll('[data-value-box]')].slice(0, 3).map(box), score: [...document.querySelectorAll('[data-score-box]')].slice(0, 3).map(box) };
    });
    console.log('SIZES ' + JSON.stringify(this.sizes));
  },
  async expect(page) {
    const c = checks(); const s = this.sizes || { value: [], score: [] };
    if (!c.ok(s.value.length && s.score.length, `value boxes=${s.value.length} score boxes=${s.score.length}`)) return c.failures;
    const [v, k] = [s.value[0], s.score[0]];
    c.ok(Math.abs(v.w - k.w) <= 2 && Math.abs(v.h - k.h) <= 2, `value box ${v.w}x${v.h} differs from score box ${k.w}x${k.h}`);
    c.ok(/per year/i.test(await page.locator('[data-value-box]').first().innerText()), 'value box has no "Per year"');
    return c.failures;
  },
};
main(spec, import.meta.url);
