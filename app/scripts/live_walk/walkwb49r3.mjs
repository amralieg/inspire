// wb49r3: REQ-627 (one go/inspire mark app-wide: favicon, header) and REQ-632 (run-level Download menu on a Runs row) on an installed App.
// Usage: --row 627|632
import { checks, main } from './rowwalk.mjs';
import { APP } from './walklib.mjs';
const rows = {
  627: {
    id: 'REQ-627', title: 'One go/inspire mark: favicon and header use the same asset',
    route: () => '/#/start',
    async steps(page) { await page.waitForTimeout(4000); },
    async expect(page) {
      const c = checks();
      const href = await page.locator('link[rel="icon"]').first().getAttribute('href').catch(() => null);
      c.ok(!!href && /favicon\.svg/.test(href), `head has no favicon.svg link: ${href}`);
      const r = await page.request.get(`${APP}/favicon.svg`);
      const body = await r.text();
      c.ok(r.status() === 200 && /<svg/.test(body) && /go\/inspire/.test(body), `favicon.svg not served as the go/inspire svg: ${r.status()}`);
      const img = page.locator('header img[alt="go/inspire"], img[alt="go/inspire"]').first();
      await c.visible(img, 'no go/inspire mark image in the header');
      const src = await img.getAttribute('src').catch(() => '');
      c.ok(/favicon\.svg/.test(src || ''), `header mark is not the favicon asset: ${src}`);
      c.ok(await img.evaluate((e) => e.complete && e.naturalWidth > 0).catch(() => false), 'header mark image did not load');
      return c.failures;
    },
  },
  632: {
    id: 'REQ-632', title: 'Run-level Download menu: Catalog xlsx, Strategy pdf, Strategy pptx on a Runs row',
    route: () => '/#/start',
    async steps(page) { await page.waitForTimeout(8000); },
    async expect(page) {
      const c = checks();
      const btns = page.getByRole('button', { name: /^Download run / });
      await c.visible(btns, 'no "Download run" button on any Runs row');
      const n = await btns.count();
      if (!n) return c.failures;
      await btns.first().click();
      const menu = page.getByRole('menu', { name: 'Download this run' });
      await c.visible(menu, 'Download menu did not open');
      const items = await menu.getByRole('menuitem').allInnerTexts();
      c.ok(items.length === 3, `menu has ${items.length} items: ${items.join(' | ')}`);
      for (const re of [/catalog.*(xlsx|excel)/i, /strategy.*pdf/i, /strategy.*(pptx|powerpoint)/i]) c.ok(items.some((t) => re.test(t)), `menu lacks ${re}: ${items.join(' | ')}`);
      console.log('MENU ITEMS', JSON.stringify(items), 'rows with button', n);
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }).catch(() => null), menu.getByRole('menuitem').first().click()]);
      if (d) { console.log('DOWNLOAD', d.suggestedFilename()); c.ok(/\.xlsx$/i.test(d.suggestedFilename()), `first item downloaded ${d.suggestedFilename()}`); }
      else c.ok(false, 'clicking the first item produced no download within 120 s');
      return c.failures;
    },
  },
};
const spec = rows[process.argv[process.argv.indexOf('--row') + 1]];
main(spec, import.meta.url);
