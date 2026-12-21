// c104w12r1 demo-run walk: REQ-654 (no impossible Value at stake), REQ-665 (Strategy Docs files download), REQ-619 (Report issue opens).
// Runs on the read-only demo run of the installed build. Rows that need data the demo lacks are not claimed here.
import { checks, main } from './rowwalk.mjs';
const MULT = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
export const spec = {
  id: 'C104W12-DEMO', title: 'Demo run: value sanity, docs download, Report issue', needs: [],
  route: () => '/#/demo/kinds-retail/review',
  async steps(page) {
    await page.waitForTimeout(6000);
    const vals = await page.evaluate(() => [...document.body.innerText.matchAll(/\$\s?([\d.,]+)\s?([KMBT])?/g)].map((m) => [m[0], m[1], m[2] || '']));
    globalThis.__vals = vals.map(([s, n, u]) => ({ s, v: parseFloat(n.replace(/,/g, '')) * (MULT[u] || 1) }));
    console.log('ROW654 values', JSON.stringify(globalThis.__vals.slice(0, 40)));
    const rep = page.getByRole('button', { name: /report/i }).or(page.getByText(/report (an )?issue/i));
    globalThis.__rep = await rep.count();
    if (globalThis.__rep) { await rep.first().click().catch(() => {}); await page.waitForTimeout(1500); console.log('ROW619 report text', (await page.evaluate(() => document.body.innerText)).slice(-500).replace(/\s+/g, ' ')); }
    const gd = page.getByRole('button', { name: /Strategy Docs/i });
    globalThis.__gd = await gd.count();
    console.log('ROW665 generate buttons', globalThis.__gd);
    globalThis.__dl = [];
    page.on('download', (d) => globalThis.__dl.push(d.suggestedFilename()));
    if (globalThis.__gd) {
      await gd.first().click().catch((e) => console.log('ROW665 click', e.message.slice(0, 120)));
      await page.waitForTimeout(4000);
      console.log('ROW665 after click', (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 900));
      console.log('ROW665 buttons', JSON.stringify(await page.evaluate(() => [...new Set([...document.querySelectorAll('button,a')].map((x) => (x.innerText || '').trim()).filter(Boolean))].slice(-30))));
      for (const name of [/pdf/i, /pptx|deck|powerpoint/i, /excel|xlsx/i, /infographic/i]) {
        const b = page.getByRole('button', { name }).or(page.getByRole('link', { name })).first();
        if (await b.count()) { const p = page.waitForEvent('download', { timeout: 20000 }).catch(() => null); await b.click().catch(() => {}); const d = await p; console.log('ROW665 download', String(name), d ? d.suggestedFilename() : 'none'); }
      }
    }
    console.log('ROW665 downloads', JSON.stringify(globalThis.__dl));
  },
  async expect() {
    const c = checks();
    c.ok(globalThis.__vals.length > 0, 'no Value at stake figures shown');
    c.ok(globalThis.__vals.every((x) => x.v < 1e9), `a value of a billion or more is shown: ${globalThis.__vals.filter((x) => x.v >= 1e9).map((x) => x.s)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
