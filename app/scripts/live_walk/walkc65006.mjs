// REQ-C65-006 (REQ-595, 627, 630): Runs (Choose) with a run whose two builds both failed reads "0 MVPs built, 2 failed"; the header mark is the square go/inspire icon, loaded, and the tab icon is the same file; score/value/saved boxes align in columns.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-C65-006', title: 'Runs: 0 MVPs built / 2 failed, header icon, aligned metric boxes', needs: [],
  route: () => '/#/start',
  async steps(page, a) { await page.locator('[data-run]').first().waitFor({ timeout: 30000 }); },
  async expect(page, a) {
    const c = checks();
    const failedCard = a.failedrun ? page.locator(`[data-run="${a.failedrun}"]`) : page.locator('[data-run]').filter({ has: page.locator('[data-run-chip="mvps_failed"]', { hasText: /^\s*[1-9]\d* failed/ }) });
    if (await c.visible(failedCard, 'no run card with a failed-builds chip'))  {
      const f = (await failedCard.first().locator('[data-run-chip="mvps_failed"]').innerText().catch(() => '')).replace(/\s+/g, ' ');
      const b = (await failedCard.first().locator('[data-run-chip="mvps_built"]').innerText().catch(() => '')).replace(/\s+/g, ' ');
      c.ok(/^\d+ failed/.test(f) && /^0 MVPs built/.test(b), `failed run reads "${b}" / "${f}", expected "0 MVPs built" and "N failed"`);
    }
    const logo = page.locator('img[alt="go/inspire"]').first();
    if (await c.visible(logo, 'header mark img[alt="go/inspire"] missing')) {
      const m = await logo.evaluate((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, ok: el.complete && el.naturalWidth > 0, src: el.getAttribute('src') }; });
      c.ok(m.ok, 'header mark did not load'); c.ok(m.w >= 20 && Math.abs(m.w - m.h) < 1, `header mark not square >= 20px: ${m.w}x${m.h}`);
      const tab = await page.locator('link[rel="icon"]').first().getAttribute('href').catch(() => null);
      c.ok(tab && String(m.src).startsWith(tab), `tab icon ${tab} is not the header mark file ${m.src}`);
    }
    const grid = await page.evaluate(() => [...document.querySelectorAll('[data-run]:not([data-run="demo"])')].map((row) => ['score', 'value', 'saved'].map((k) => { const e = row.querySelector(`[data-metric="${k}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { left: Math.round(r.left), w: Math.round(r.width) }; })));
    c.ok(grid.length > 0 && grid.every((r) => r.every(Boolean)), 'a run line lacks its score, value or saved box');
    for (let i = 0; i < 3; i++) { const col = grid.map((r) => r[i]).filter(Boolean); c.ok(col.every((b) => Math.abs(b.left - col[0].left) <= 1 && Math.abs(b.w - col[0].w) <= 1), `metric column ${i} not aligned across runs`); }
    return c.failures;
  },
};
main(spec, import.meta.url);
