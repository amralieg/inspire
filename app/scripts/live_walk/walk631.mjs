// REQ-631: value is red, discovery cost saved is green, score is blue, on the demo Review page (the fresh App holds no use cases).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-631', title: 'Value red, discovery cost green, score blue', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.getAttribute('src')).filter((u) => /assets\//.test(u || '')));
    console.log(`ASSETS ${a.assets.join(' ')}`);
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }).catch(() => {});
    await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 20000 });
    await page.waitForTimeout(4000);
    const m = /^#\/demo\/([^/]+)/.exec(await page.evaluate(() => location.hash));
    if (!m) throw new Error('demo did not open');
    await page.evaluate((h) => { location.hash = h; }, `#/demo/${m[1]}/review`);
    await page.waitForSelector('[data-value-box]', { timeout: 60000 });
    await page.waitForTimeout(3000);
    a.info = await page.evaluate(() => {
      const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const out = {};
      for (const e of document.querySelectorAll('[data-metric]')) {
        if (e.getBoundingClientRect().width <= 0) continue;
        (out[e.getAttribute('data-metric')] ||= []).push(rgb(getComputedStyle(e).backgroundColor));
      }
      return out;
    });
    console.log(`INFO ${JSON.stringify(a.info)}`);
  },
  async expect(page, a) {
    const c = checks(); const i = a.info || {};
    const dom = { value: (r, g, b) => r > g && r > b, saved: (r, g, b) => g > r && g > b, score: (r, g, b) => b > r && b > g };
    for (const k of Object.keys(dom)) {
      const boxes = i[k] || [];
      c.ok(boxes.length > 0, `no visible ${k} box`);
      for (const bg of boxes) c.ok(dom[k](...bg), `${k} box not ${k === 'value' ? 'red' : k === 'saved' ? 'green' : 'blue'}-tinted: ${JSON.stringify(bg)}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
