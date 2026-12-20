// REQ-627: one go/inspire Nova mark is used app-wide. Walks the favicon, the Header brand and the Landing nav brand (Settings and RunStatus are not mounted by the App shell; their proof is the unit test test/req646UcIcon.test.mjs).
// Usage: no args. Screenshot per viewport is named REQ-627_<viewport>.png by the runner.
import { checks, main } from './rowwalk.mjs';
const loaded = (loc) => loc.first().evaluate((el) => ({ src: el.getAttribute('src'), w: el.naturalWidth, alt: el.getAttribute('alt') })).catch(() => null);
export const spec = {
  id: 'REQ-627', title: 'One go/inspire icon: favicon, Landing and Header (#/runs) use the same mark', needs: [],
  route: () => '/#/home',
  async steps(page) { await page.waitForTimeout(1500); },
  async expect(page) {
    const c = checks();
    const link = await page.locator('link[rel="icon"]').first().getAttribute('href').catch(() => null);
    c.ok(link && link.includes('favicon.svg'), `favicon link is ${link}`);
    const fav = await page.evaluate(async (h) => { const r = await fetch(h); return { s: r.status, t: r.headers.get('content-type') || '', b: (await r.text()).includes('<svg') }; }, link || '/favicon.svg');
    c.ok(fav.s === 200 && fav.b, `favicon.svg not served as svg: ${JSON.stringify(fav)}`);
    console.log(`FAVICON ${link} ${JSON.stringify(fav)}`);
    const land = page.locator('nav img[alt="go/inspire"]');
    if (await c.visible(land, 'Landing nav mark not visible')) {
      const l = await loaded(land); console.log(`LANDING ${JSON.stringify(l)}`);
      c.ok(l && l.src.startsWith('/favicon.svg#bare') && l.w > 0, `Landing mark not the shared svg: ${JSON.stringify(l)}`);
    }
    const header = page.locator('button[title="go/inspire home"] img[alt="go/inspire"]');
    await page.goto(`${new URL(page.url()).origin}/#/runs`, { waitUntil: 'domcontentloaded' });
    if (await c.visible(header, 'Header brand mark not visible')) {
      const h = await loaded(header); console.log(`HEADER ${JSON.stringify(h)}`);
      c.ok(h && h.src.startsWith('/favicon.svg#bare') && h.w > 0, `Header mark not the shared svg: ${JSON.stringify(h)}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
