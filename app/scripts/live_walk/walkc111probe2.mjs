// c111wl11r1: deeper probe (walk only). Dumps the MVP surfaces: Start MVP figures, the runs' Build pages, Open App links, document downloads. Never fails on its own text.
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'C111WL11-PROBE2', title: 'Probe MVP surfaces', needs: [], route: () => '/',
  async steps(page) {
    const base = () => page.url().replace(/#.*$/, '');
    const dump = async (k, hash, extra) => {
      await page.goto(base() + hash, { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(7000);
      const d = await page.evaluate(() => ({
        text: document.body.innerText.replace(/\s+/g, ' '),
        hrefs: [...document.querySelectorAll('a[href]')].map((a) => (a.getAttribute('data-open-app') !== null ? 'OPENAPP ' : '') + a.getAttribute('href')).filter((h) => !h.endsWith('#')).slice(0, 60),
        buttons: [...new Set([...document.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') || b.innerText || '').trim().slice(0, 40)).filter(Boolean))].slice(0, 80),
        hooks: [...new Set([...document.querySelectorAll('[data-open-app],[data-run-open-app],[data-mvp-card],[data-app-url],[data-doc],[data-download]')].map((e) => e.tagName + ':' + [...e.attributes].map((a) => a.name).filter((n) => n.startsWith('data-')).join(',')))].slice(0, 30),
      }));
      seen[k] = d; console.log('P2', k, JSON.stringify({ ...d, text: d.text.slice(0, 3500) }));
      return d;
    };
    const st = await dump('start', '#/start');
    const runs = await dump('runs', '#/runs');
    // follow the first run card Open that says MVPs
    const hrefs = [...runs.hrefs, ...st.hrefs].filter((h) => /#\/(run|runs|review|results|build)\//.test(h));
    console.log('P2 runhrefs', JSON.stringify(hrefs.slice(0, 40)));
    let n = 0;
    for (const h of [...new Set(hrefs)].slice(0, 6)) {
      const hash = h.slice(h.indexOf('#'));
      await dump('run' + n++, hash);
    }
  },
  async expect() { const c = checks(); c.ok(!!seen.start, 'probe incomplete'); return c.failures; },
};
main(spec, import.meta.url);
