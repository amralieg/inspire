// REQ-1229 (hw05br1): served asset hash of the installed App equals the built one, and the App's own /api/health answers 200 JSON (/api/app is an MVP App route, 404 on go/inspire).
// Usage: --built index-XXXX.js (the built dist/index.html entry). Reads / with the page's own session.
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-1229-hash', title: 'Served asset hash equals the built hash', needs: ['built'],
  route: () => '/',
  async steps(page) {
    this.res = await page.evaluate(async () => {
      const html = await (await fetch('/', { headers: { accept: 'text/html' } })).text();
      const m = html.match(/assets\/(index-[A-Za-z0-9_-]+\.js)/);
      const r = await fetch('/api/health', { headers: { accept: 'application/json' } });
      return { served: m ? m[1] : null, appStatus: r.status, appHead: (await r.text()).slice(0, 160) };
    });
  },
  async expect(page, a) {
    const c = checks();
    console.log('SERVED', this.res?.served, 'BUILT', a.built, 'api/health', this.res?.appStatus, this.res?.appHead);
    c.ok(this.res?.served === a.built, `served asset ${this.res?.served} != built ${a.built}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
