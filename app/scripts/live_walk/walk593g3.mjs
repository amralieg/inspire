// REQ-593g-3: the use case page of a per-use-case catalog PDF (header, scores row, ribbons) is tidy: small aligned boxes.
// Usage: --session <run id>; the use-case catalog PDF must already be generated (journey_docs.mjs does it). Opens it in the Documents viewer and
// saves every drawn page (canvas data-pdf-page) as shots/REQ-593g-3_<viewport>_p<n>.png for review; fails when there is no use-case page or a page is blank.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-593g-3', title: 'Use case PDF: page top is small, aligned and tidy (page saved for review)', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 60000 }); await page.waitForTimeout(2000);
    await page.locator('[data-overview-panel=documents]').click(); await page.waitForTimeout(3000);
    const b = page.locator('[data-doc-file] button[aria-label$="_catalog_en.pdf"]:not([aria-label^="View Live_walk"])').first();
    await b.waitFor({ state: 'visible', timeout: 30000 });
    globalThis.__w593 = { name: await b.getAttribute('aria-label') };
    await b.click(); await page.locator('[data-pdf-page="2"]').waitFor({ timeout: 60000 }).catch(() => {}); await page.waitForTimeout(4000);
  },
  async expect(page, a) {
    const c = checks(); const pages = page.locator('[data-pdf-page]'); const n = await pages.count();
    c.ok(n >= 2, `PDF viewer drew ${n === 1 ? "1 page" : n + " pages"}, expected a cover and a use case page`);
    const vp = page.viewportSize()?.width >= 1400 ? 'desktop' : 'laptop';
    for (let i = 0; i < n; i++) {
      const el = pages.nth(i);
      const ink = await el.evaluate((cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; const seen = new Set(); for (let j = 0; j < d.length; j += 4 * Math.max(1, Math.floor(d.length / 4 / 400))) seen.add(d[j] + ',' + d[j + 1] + ',' + d[j + 2]); return seen.size; }).catch(() => 0);
      c.ok(ink > 2, `page ${i + 1} is blank`);
      if (a?.out) await el.screenshot({ path: `${a.out}/shots/REQ-593g-3_${vp}_p${i + 1}.png` }).catch(() => {});
    }
    console.log(`W593G3 file=${globalThis.__w593?.name} pages=${n} viewport=${vp}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
