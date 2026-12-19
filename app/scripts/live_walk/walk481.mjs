// REQ-481: every page that shows a dollar value also shows the value disclaimer (estimated, not promised; validate with specialist teams).
// Opens the demo from Start and visits its pages: a page showing a $ amount must hold [data-value-disclaimer] with the full text. FAIL if no page shows a value (nothing proven).
import { checks, main } from './rowwalk.mjs';
const FULL = /Estimated or calculated value, not a promised value\. Databricks does not promise or guarantee this number\. Specialist business value teams in your organization must validate every number/;
export const spec = {
  id: 'REQ-481', title: 'Value pages carry the estimated-not-promised disclaimer', needs: [],
  route: () => '/#/start',
  async steps(page, a) {
    const vw = page.viewportSize()?.width || 0;
    await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 30000 });
    await page.waitForTimeout(5000);
    this.seen = [];
    for (const word of ['review', 'run', 'build', 'monitor', 'start']) {
      const m = page.url().match(/#\/demo\/([^/]+)/);
      if (!m) { this.seen.push({ word, error: 'not in demo: ' + page.url() }); continue; }
      await page.goto(page.url().split('#')[0] + `#/demo/${m[1]}/${word}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(6000);
      const text = await page.locator('body').innerText();
      const hit = text.match(/.{0,40}\$\s?\d[\d,.]*\s?[KMB]?.{0,20}/);
      const money = !!hit;
      const disc = await page.locator('[data-value-disclaimer]').count();
      const full = FULL.test(text.replace(/\s+/g, ' '));
      this.seen.push({ word, money, disc, full, hit: hit ? hit[0].replace(/\s+/g, ' ') : '' });
      await page.screenshot({ path: `${a.out}/shots/REQ-481_${vw}_${word}.png` }).catch(() => {});
    }
    console.log('REQ-481 pages', JSON.stringify(this.seen));
  },
  async expect() {
    const c = checks(); const seen = spec.seen || [];
    const valued = seen.filter((s) => s.money);
    c.ok(valued.length > 0, 'no demo page showed a dollar value, nothing proven: ' + JSON.stringify(seen));
    for (const s of valued) c.ok(s.disc > 0 && s.full, `page ${s.word} shows a value without the full disclaimer`);
    return c.failures;
  },
};
main(spec, import.meta.url);
