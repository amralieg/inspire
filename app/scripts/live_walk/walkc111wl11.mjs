// c111wl11: probe the installed App for the rows REQ-AUD-04/08/10, REQ-563, REQ-530. Dumps what each surface shows; never fails on its own text.
// Usage: --row probe
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'C111WL11-PROBE', title: 'Probe surfaces for REQ-AUD-04, REQ-AUD-08, REQ-AUD-10, REQ-563, REQ-530', needs: [],
  route: () => '/',
  async steps(page) {
    const go = async (hash) => {
      await page.goto(page.url().replace(/#.*$/, '') + hash, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(6000);
      return page.evaluate(() => ({
        text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1800),
        links: [...document.querySelectorAll('a[href*="#/"]')].map((a) => a.getAttribute('href')).slice(0, 40),
        runBoxes: document.querySelectorAll('[data-run-boxes]').length, accessNote: document.querySelectorAll('[data-data-access-note]').length,
      }));
    };
    seen = { home: await go('#/home'), start: await go('#/start'), runs: await go('#/runs') };
    for (const [k, v] of Object.entries(seen)) console.log('PROBE', k, JSON.stringify(v));
  },
  async expect() { const c = checks(); c.ok(Object.keys(seen).length === 3, 'probe incomplete'); return c.failures; },
};
main(spec, import.meta.url);
