// Served asset hash check: the App's index.html must reference the built bundle. Args: --built index-XXXX.js
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'HASH', title: 'Served asset hash equals the build', needs: ['built'],
  route: () => '/#/home',
  async steps(page, a) {
    a.state = { served: await page.evaluate(async () => { const t = await (await fetch('/', { cache: 'no-store' })).text(); return [...t.matchAll(/assets\/(index-[\w-]+\.(?:js|css))/g)].map((m) => m[1]); }) };
    console.log('SERVED', JSON.stringify(a.state.served));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.state.served.includes(a.built), `served ${JSON.stringify(a.state.served)} lacks built ${a.built}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
