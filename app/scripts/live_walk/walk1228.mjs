// REQ-1228: GET /api/app on a generated-App shell answers 200 with JSON (it answered HTTP 500 on a stale shell).
// Usage: no extra args. Opens the App home, then reads /api/app with the page's own session.
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-1228', title: 'GET /api/app answers 200 with JSON', needs: [],
  route: () => '/',
  async steps(page) {
    this.res = await page.evaluate(async () => {
      const r = await fetch('/api/app', { headers: { accept: 'application/json' } });
      const text = await r.text();
      let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
      return { status: r.status, isObject: !!json && typeof json === 'object', head: text.slice(0, 120) };
    });
  },
  async expect() {
    const c = checks();
    c.ok(this.res?.status === 200, `GET /api/app answered HTTP ${this.res?.status}: ${this.res?.head}`);
    c.ok(this.res?.isObject, `GET /api/app body is not a JSON object: ${this.res?.head}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
