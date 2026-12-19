// REQ-AUD-12 (REQ-594k): effort saved on a finished run, compared with the same counts read by SQL.
// Usage: [--build index-XXXX.js] --session ID --uses N --mvps M --docs D [--rate 250 --h-uc 6 --h-mvp 80 --h-doc 16] (N, M, D are the SQL counts of the run's active use cases, live MVPs and use cases with documents).
// Surfaces: #/start run box "Discovery effort saved" (amount + "H consultant hours", hours table when opened) and the Results header card of the same run. Both must equal the SQL-derived hours x rate.
import { checks, main } from './rowwalk.mjs';
let seen = {};
const num = (v, d) => (Number.isFinite(Number(v)) && v !== undefined && v !== true ? Number(v) : d);
const money = (s) => Number(String(s).replace(/[^0-9.]/g, ''));
export const spec = {
  id: 'REQ-AUD-12', title: 'Effort saved on a run equals hours per use case, MVP and document times the rate, from SQL counts', needs: ['session', 'uses'],
  route: () => '/#/start',
  async steps(page, a) {
    const base = page.url().split('#')[0];
    await page.waitForSelector('[data-run-boxes]', { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(4000);
    const scope = `[data-run="${a.session}"]`; // the walked run's own row, never another run's box
    // #/start lists only the 5 newest runs; the walked run is older, so expand the list first.
    if (!(await page.$(scope))) await page.locator('button:has-text("more run")').first().click().catch(() => {});
    await page.waitForSelector(`${scope} [data-run-boxes]`, { timeout: 30000 }).catch(() => {});
    const boxes = await page.$$eval(`${scope} [data-run-boxes]`, (els) => els.map((e) => {
      const b = e.querySelector('[data-saved-open]');
      return { saved: (b?.innerText || '').replace(/\s+/g, ' ').trim() };
    }));
    const overall = await page.$eval('[data-overall]', (e) => e.innerText.replace(/\s+/g, ' ')).catch(() => '');
    await page.locator(`${scope} [data-saved-open]`).first().click().catch(() => {});
    await page.waitForTimeout(800);
    const table = await page.$eval('[data-consultant-hours]', (e) => e.innerText.replace(/\s+/g, ' ')).catch(() => '');
    await page.screenshot({ path: `${a.out}/shots/${spec.id}_start_${page.viewportSize().width}.png` }).catch(() => {});
    await page.goto(`${base}#/review/${a.session}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-consultant-saved]', { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(4000);
    const header = await page.$eval('[data-consultant-saved]', (e) => e.innerText.replace(/\s+/g, ' ')).catch(() => '');
    const assets = await page.$$eval('script[src],link[rel=stylesheet][href]', (els) => els.map((e) => e.getAttribute('src') || e.getAttribute('href')));
    seen = { boxes, overall, table, header, assets };
    console.log('aud12 seen', JSON.stringify(seen).slice(0, 1500));
  },
  async expect(page, a) {
    const c = checks();
    const uses = num(a.uses, 0), mvps = num(a.mvps, 0), docs = num(a.docs, 0);
    const hUc = num(a['h-uc'], 6), hMvp = num(a['h-mvp'], 80), hDoc = num(a['h-doc'], 16), rate = num(a.rate, 250);
    const hours = uses * hUc + mvps * hMvp + docs * hDoc;
    const amount = hours * rate;
    c.ok(seen.boxes.length > 0, 'no run box on #/start (needs a finished run)');
    c.ok(seen.boxes.some((b) => money(b.saved.split('$').pop()) === amount || b.saved.includes(`${hours} consultant hours`)), `#/start run box does not show ${hours} h / ${amount} (SQL counts uses=${uses} mvps=${mvps} docs=${docs}); saw ${JSON.stringify(seen.boxes)}`);
    c.ok(seen.table.includes(`${hours} hours`), `#/start hours table total is not ${hours} hours: ${seen.table.slice(0, 300)}`);
    c.ok(new RegExp(`\\b${hours}\\b`).test(seen.header) || seen.header.replace(/,/g, '').includes(String(amount)), `Results header card does not show ${hours} h or ${amount}: ${seen.header.slice(0, 300)}`);
    if (a.build) c.ok((seen.assets || []).some((s) => s.includes(a.build)), `served assets ${JSON.stringify(seen.assets)} lack build ${a.build}`);
    console.log('aud12 served assets', JSON.stringify(seen.assets));
    return c.failures;
  },
};
main(spec, import.meta.url);
