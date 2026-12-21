// REQ-752-c27 (Amr: "no value box", answer "Score box"): the built use case header on the Build page shows the Inspire score in a score box and no value box. Row check on the installed build: open the first use case, read the header score box and its value, assert no value box in the header.
import { checks, main } from './rowwalk.mjs';
import { firstUseCaseId } from './lifecyclePlan.mjs';
export const spec = {
  id: 'REQ-752-c27', title: 'Use case header: score box, no value box', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForSelector('[data-score-box]', { timeout: 120000 });
    if (!a.uc) {
      // The review page opens a use case in a side drawer and keeps the URL, so the id comes from the page's own use case list call (same query: session, database, warehouse).
      const list = await page.evaluate(async () => {
        const u = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\/api\/inspire\/usecases\?/.test(n));
        if (!u) return null;
        const r = await fetch(u); return r.ok ? r.json() : null;
      });
      a.uc = firstUseCaseId(list);
      console.log(`LIST first use case ${a.uc}`);
    }
    console.log(`UC ${a.uc}`);
    await page.goto(new URL(`/#/build/${a.session}/${a.uc}`, page.url()).href, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('header[data-pinned-name]', { timeout: 120000 });
    await page.waitForTimeout(2500);
    a.header = await page.evaluate(() => {
      const h = document.querySelector('header[data-pinned-name]');
      const s = h.querySelector('[data-score-box] [data-stat-value]');
      return { scoreBoxes: h.querySelectorAll('[data-score-box]').length, score: s ? s.textContent.trim() : null, valueBoxes: h.querySelectorAll('[data-value-box]').length, valueEstimate: h.querySelectorAll('[data-value-estimate]').length, name: h.querySelector('h2')?.textContent, assets: [...document.querySelectorAll('script[src]')].map((e) => e.getAttribute('src')).filter((u) => /assets\//.test(u || '')) };
    });
    console.log(`HEADER ${JSON.stringify(a.header)}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.header?.scoreBoxes === 1, `header score boxes ${a.header?.scoreBoxes}, want 1`);
    c.ok(a.header?.score && /\d/.test(a.header.score), `score box text ${a.header?.score}`);
    c.ok(a.header?.valueBoxes === 0, `header value boxes ${a.header?.valueBoxes}, want 0`);
    return c.failures;
  },
};
main(spec, import.meta.url);
