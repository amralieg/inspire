// Served asset hash = build (CLAUDE.md section 3). Usage: --want index-XXXX.js. Reads the entry script of the served App and compares it with the built one.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'HASH', title: 'Served entry asset equals the built one', needs: ['want'],
  route: () => '/',
  async expect(page, a) {
    const c = checks();
    const srcs = await page.locator('script[src]').evaluateAll((l) => l.map((e) => e.getAttribute('src')));
    const got = (srcs.find((s) => /assets\/index-[^/]+\.js/.test(s)) || '').split('/').pop();
    console.log(`SERVED ${got} BUILT ${a.want}`);
    c.ok(got === a.want, `served ${got || 'none'} != built ${a.want}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
