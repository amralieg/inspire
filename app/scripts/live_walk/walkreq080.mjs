// REQ-080: the Records list of a built session over a 10,000,000-row use-case table opens and pages. Usage: --runid <hosted page id> [--limitms 15000].
// Records the time to the first page (route open to the pager text) and to page 2 (Next click to the changed pager text), and every /api/records answer time.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-080', title: 'Records list over a 10,000,000-row table opens and pages', needs: ['runid'],
  route: (a) => `/run/${a.runid}/`,
  async steps(page, a) {
    const t0 = Date.now(); a.api = [];
    page.on('response', async (r) => { if (/api\/records/.test(r.url())) a.api.push({ status: r.status(), at: Date.now() - t0 }); });
    const pager = page.locator('.pager-n');
    const start = Date.now();
    try { await pager.first().waitFor({ state: 'visible', timeout: 60000 }); } catch {
      const links = await page.locator('a[href*="#/"]').evaluateAll((l) => l.map((e) => e.getAttribute('href')).slice(0, 12)).catch(() => []);
      a.links = links; const rec = page.locator('a,button').filter({ hasText: /^Records$/i }).first();
      if (await rec.count()) await rec.click();
      await pager.first().waitFor({ state: 'visible', timeout: 60000 });
    }
    a.firstMs = Date.now() - start; a.firstText = (await pager.first().innerText()).replace(/\s+/g, ' ');
    a.rows1 = await page.locator('tbody tr').count();
    await page.screenshot({ path: `${a.out}/shots/REQ-080_page1_${a.viewport || 'v'}.png` }).catch(() => {});
    const t1 = Date.now();
    await page.locator('button[aria-label="Next page"]').first().click();
    await page.waitForFunction((was) => { const e = document.querySelector('.pager-n'); return e && e.textContent.replace(/\s+/g, ' ') !== was; }, a.firstText, { timeout: 60000 });
    a.secondMs = Date.now() - t1; a.secondText = (await pager.first().innerText()).replace(/\s+/g, ' ');
    a.rows2 = await page.locator('tbody tr').count();
    console.log(`TIMING first=${a.firstMs}ms "${a.firstText}" rows=${a.rows1} | page2=${a.secondMs}ms "${a.secondText}" rows=${a.rows2} | api=${JSON.stringify(a.api)}`);
  },
  async expect(page, a) {
    const c = checks(); const limit = Number(a.limitms) || 15000;
    c.ok(a.rows1 > 0, `page 1 shows ${a.rows1} rows`); c.ok(a.rows2 > 0, `page 2 shows ${a.rows2} rows`);
    c.ok(a.firstMs <= limit, `first page took ${a.firstMs}ms > ${limit}ms`); c.ok(a.secondMs <= limit, `page 2 took ${a.secondMs}ms > ${limit}ms`);
    c.ok(a.firstText !== a.secondText, 'page 2 text equals page 1');
    return c.failures;
  },
};
main(spec, import.meta.url);
