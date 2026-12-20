// Read-only probe (REQ-288 walk prep): Build page of each entity-matching use case: status text and Open App link. Never starts a build.
import { main } from './rowwalk.mjs';
const T = [['1797767014766104848', 'AI184UC001'], ['1797757928071199585', 'AI182UC001'], ['1797707005602931208', 'AI170UC001']];
export const spec = {
  id: 'PROBE-C120E3B', title: 'Entity-matching build page probe', needs: [], route: () => '/#/home',
  async steps(page) {
    for (const [s, u] of T) {
      await page.goto(`${page.url().split('#')[0]}#/build/${s}/${u}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(9000);
      const o = await page.evaluate(() => ({ text: document.body.innerText.slice(0, 900), links: [...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => /databricksapps/.test(h)).slice(0, 5), btns: [...document.querySelectorAll('button')].map((b) => b.innerText.trim()).filter(Boolean).slice(0, 25) }));
      console.log('BUILDPROBE', JSON.stringify({ s, u, ...o }));
    }
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
