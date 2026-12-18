// REQ-524: in the Review side panel the VALUE box is the filled one, the SCORE box is not the same fill, and the status pill sits inside the value box,
// below "Per year", touching no text. Opens the first recorded demo of the App (/api/showcase); no run of the user's is needed.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-524', title: 'Side panel: value box filled, score box plain, pill inside the box', needs: [],
  route: () => '/#/',
  async steps(page, a) {
    const list = await page.evaluate(() => fetch('/api/showcase').then((r) => r.json()).catch(() => ({})));
    const items = Array.isArray(list) ? list : (list.showcases || list.items || Object.values(list));
    this.demo = (items.find((s) => s && s.id) || {}).id;
    console.log('SHOWCASE', JSON.stringify(this.demo));
    if (!this.demo) return;
    await page.goto(`${new URL(page.url()).origin}/#/demo/${encodeURIComponent(this.demo)}/review`, { waitUntil: 'domcontentloaded' });
    const row = page.locator('[data-use-case-row]').first();
    await row.waitFor({ timeout: 60000 });
    await row.locator('[data-row-name]').click();
    await page.locator('[data-review-reader]').waitFor({ timeout: 30000 });
    await page.waitForTimeout(2500);
  },
  async expect(page) {
    const c = checks();
    if (!this.demo) { c.ok(false, 'the App lists no demo showcase, so no side panel with a value can be opened'); return c.failures; }
    const reader = page.locator('[data-review-reader]');
    const value = reader.locator('[data-value-box]').first();
    const score = reader.locator('[data-score-box]').first();
    c.ok(await value.count() > 0, 'no value box in the side panel');
    c.ok(await score.count() > 0, 'no score box in the side panel');
    if (c.failures.length) return c.failures;
    const bg = (l) => l.evaluate((e) => getComputedStyle(e).backgroundColor);
    const [vb, sb] = [await bg(value), await bg(score)];
    c.ok(vb !== sb, `value and score boxes share the fill ${vb}`);
    c.ok(vb !== 'rgba(0, 0, 0, 0)', 'the value box has no fill');
    const m = await value.evaluate((box) => {
      const r = (el) => { if (!el) return null; const x = el.getBoundingClientRect(); return { l: x.left, r: x.right, t: x.top, b: x.bottom }; };
      const q = (s) => box.querySelector(s);
      return { box: r(box), tag: r(q('[data-value-tag]')), period: r(q('[data-value-period]')), amount: r(q('[data-value-amount]')) };
    });
    console.log('RECTS', JSON.stringify({ vb, sb, ...m }));
    if (m.tag) {
      const hit = (x, y) => x && y && x.l < y.r - 0.5 && y.l < x.r - 0.5 && x.t < y.b - 0.5 && y.t < x.b - 0.5;
      c.ok(m.tag.l >= m.box.l && m.tag.r <= m.box.r && m.tag.t >= m.box.t && m.tag.b <= m.box.b - 2, 'the pill is not inside the value box with 2px to the bottom border');
      c.ok(!hit(m.tag, m.period) && !hit(m.tag, m.amount), 'the pill touches the period or the amount');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
