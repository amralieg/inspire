// Exploration of the read-only demo run: Review page counts, value strings, buttons. Prints PROBE lines; never fails on content.
import { main } from './rowwalk.mjs';
const clip = (s, n = 500) => String(s).replace(/\s+/g, ' ').slice(0, n);
export const spec = {
  id: 'PROBE-104B', title: 'Demo run Review page', needs: [],
  route: () => '/#/demo/kinds-retail/review',
  async steps(page) {
    await page.waitForTimeout(6000);
    const info = await page.evaluate(() => {
      const t = document.body.innerText;
      const money = [...t.matchAll(/\$\s?[\d.,]+\s?(?:K|M|B|T|bn|k)?/g)].map((m) => m[0]);
      const btns = [...document.querySelectorAll('button,a,[role=tab]')].map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean);
      return { len: t.length, money: money.slice(0, 40), btns: [...new Set(btns)].slice(0, 80), head: t.slice(0, 900) };
    });
    console.log('PROBE review', JSON.stringify(info).slice(0, 3500));
    for (const tab of ['start', 'monitor', 'build', 'run']) {
      await page.goto(`${new URL(page.url()).origin}/#/demo/kinds-retail/${tab}`); await page.waitForTimeout(3000);
      const b = await page.evaluate(() => [...new Set([...document.querySelectorAll('button,a')].map((x) => (x.innerText || '').trim()).filter(Boolean))].slice(0, 50));
      console.log('PROBE', tab, clip(await page.evaluate(() => document.body.innerText), 300), JSON.stringify(b).slice(0, 800));
    }
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
