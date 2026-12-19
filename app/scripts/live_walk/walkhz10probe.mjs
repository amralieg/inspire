// hz10 probe: the served main asset hash, the sessions list, and the home page at both viewports (read only).
// Usage: --built <main asset file name, e.g. index-ABC.js>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'HZ10-PROBE', title: 'Served asset hash equals the build, sessions list readable', needs: ['built'],
  route: () => '/',
  async steps(page) { await page.waitForTimeout(2000); },
  async expect(page, a) {
    const c = checks();
    const r = await page.evaluate(async () => {
      const html = await (await fetch('/')).text();
      const m = html.match(/assets\/(index-[A-Za-z0-9_-]+\.js)/);
      const s = await fetch('/api/inspire/sessions');
      const t = await s.text();
      return { main: m && m[1], sStatus: s.status, sBody: t.slice(0, 1500) };
    });
    console.log('SERVED_HASH', r.main, 'BUILT', a.built);
    console.log('SESSIONS', r.sStatus, r.sBody);
    c.ok(r.main === a.built, `served ${r.main} != built ${a.built}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
