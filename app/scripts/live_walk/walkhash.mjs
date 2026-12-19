// Served asset hash vs the built hash (D-G19-3 proof that the walk ran on the build under test).
// Usage: --built <index-XXXX.js name from frontend/dist/assets of the installed bundle>. Reads the App home html with the page's own session.
import { checks, main } from './rowwalk.mjs';
import { args } from './walklib.mjs';

export const spec = {
  id: 'SERVED-HASH', title: 'served index asset equals the built index asset', needs: ['built'],
  route: () => '/',
  async steps(page) {
    this.res = await page.evaluate(async () => {
      const html = await (await fetch('/', { headers: { accept: 'text/html' } })).text();
      return { assets: [...html.matchAll(/assets\/(index-[A-Za-z0-9_-]+\.js)/g)].map((m) => m[1]) };
    });
  },
  async expect() {
    const c = checks();
    const built = args(process.argv.slice(2)).built;
    console.log(`SERVED-HASH served=${JSON.stringify(this.res?.assets)} built=${built}`);
    c.ok((this.res?.assets || []).includes(built), `served ${JSON.stringify(this.res?.assets)} does not include built ${built}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
