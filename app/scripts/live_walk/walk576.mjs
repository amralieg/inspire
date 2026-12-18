// REQ-576: a page that shows business value has the disclaimer once, above the first value, and the value box is red (not green on red).
// Opens the demo from the Start page, then its Review page. Usage: no extra args.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-576', title: 'Value disclaimer once at the top, value box red', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.getAttribute('src')).filter((u) => /assets\//.test(u || '')));
    console.log(`ASSETS ${a.assets.join(' ')}`);
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }).catch(() => {});
    await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 20000 });
    await page.waitForTimeout(4000);
    const hash = await page.evaluate(() => location.hash);
    a.hash = hash;
    const m = /^#\/demo\/([^/]+)/.exec(hash);
    if (!m) throw new Error(`demo did not open: hash=${hash}`);
    await page.evaluate((h) => { location.hash = h; }, `#/demo/${m[1]}/review`);
    await page.waitForSelector('[data-value-box]', { timeout: 60000 });
    await page.waitForTimeout(2000);
    a.discBefore = await page.locator('[data-value-disclaimer]').count();
    await page.getByRole('button', { name: 'Why?' }).first().click({ timeout: 20000 });
    await page.waitForTimeout(1000);
    a.info = await page.evaluate(() => {
      const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const boxes = [...document.querySelectorAll('[data-value-box]')].filter((b) => b.getBoundingClientRect().width > 0);
      const discs = [...document.querySelectorAll('[data-value-disclaimer]')].filter((d) => d.getBoundingClientRect().width > 0);
      const first = boxes[0];
      const cs = first && getComputedStyle(first);
      return {
        boxes: boxes.length, discs: discs.length,
        discTop: discs[0]?.getBoundingClientRect().top, boxTop: first?.getBoundingClientRect().top,
        bg: cs && rgb(cs.backgroundColor), amount: first?.querySelector('[data-value-amount]') && rgb(getComputedStyle(first.querySelector('[data-value-amount]')).color),
      };
    });
    console.log(`BEFORE_WHY ${a.discBefore}`);
    console.log(`INFO ${JSON.stringify(a.info)}`);
  },
  async expect(page, a) {
    const c = checks(); const i = a.info || {};
    c.ok(a.discBefore === 0, `disclaimer shown before Why? is opened: ${a.discBefore}`);
    c.ok(i.boxes > 0, 'no visible value box');
    c.ok(i.discs === 1, `disclaimer count ${i.discs}, want 1`);
    c.ok(i.discTop !== undefined && i.boxTop !== undefined && i.discTop < i.boxTop, `disclaimer (${i.discTop}) not above first value box (${i.boxTop})`);
    const [r, g, b] = i.bg || [0, 0, 0];
    c.ok(r > g && r > b, `value box background not red-tinted: ${JSON.stringify(i.bg)}`);
    const [ar, ag] = i.amount || [0, 0];
    c.ok(!(ag > ar), `value amount text is green: ${JSON.stringify(i.amount)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
