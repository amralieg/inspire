// Served asset hash check: the page's script and stylesheet files must be files of the installed build (--built a,b,c = the built asset file names).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'HASH_SERVED_BUILD', title: 'served asset hashes equal the installed build', needs: ['built'],
  route: () => '/',
  async steps(page, a) { await page.waitForTimeout(2000); a.served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop())); console.log('SERVED ' + a.served.join(',')); },
  async expect(page, a) {
    const c = checks(); const built = String(a.built).split(',');
    c.ok(a.served.length > 0, 'no served assets found');
    for (const s of a.served) c.ok(built.includes(s), `served ${s} is not in the build (${built.join(',')})`);
    return c.failures;
  },
};
main(spec, import.meta.url);
