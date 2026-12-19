// REQ-1229: the installed build serves the viewer-gate fix (MVP App that lists its source is gated on the source, not refused); served asset hash = build.
// Usage: --build <index asset hash, e.g. index-BWby2VSo.js>. Checks: home renders, /api/health answers 200, the served index asset names the build.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1229', title: 'Installed build serves the viewer-gate fix; served assets match the build', needs: ['build'],
  route: () => '/#/home',
  async steps(page, a) {
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((s) => /assets\//.test(s)));
    console.log('ASSETS ' + a.assets.join(' '));
    a.health = await page.evaluate(async () => { const r = await fetch('/api/health'); return { status: r.status, body: (await r.text()).slice(0, 200) }; });
    console.log('HEALTH ' + JSON.stringify(a.health));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.assets.some((s) => s.includes(String(a.build))), `served assets ${a.assets.join(',') || 'none'} do not contain build ${a.build}`);
    c.ok(a.health?.status === 200, `GET /api/health answered ${a.health?.status}`);
    await c.visible(page.getByRole('button', { name: 'Get Started' }), 'home page did not render its Get Started button');
    return c.failures;
  },
};
main(spec, import.meta.url);
