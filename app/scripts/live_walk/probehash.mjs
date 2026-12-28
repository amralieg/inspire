// Read-only probe: prints the asset files the App serves and its version/health answers. No args.
import { main } from './rowwalk.mjs';
export const spec = {
  id: 'PROBE-HASH', title: 'Served asset hash and version', needs: [], route: () => '/',
  async steps(page) {
    const out = await page.evaluate(async () => {
      const get = async (p) => { const r = await fetch(p); return { p, status: r.status, text: (await r.text()).slice(0, 300) }; };
      return { scripts: [...document.scripts].map((s) => s.src).filter(Boolean), css: [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href), api: [await get('/api/version'), await get('/api/health')] };
    });
    console.log('HASH', JSON.stringify(out));
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
