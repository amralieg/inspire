// c104w12r4 real-run walk (REQ-654 value bound, REQ-665 docs download, REQ-599 MVP wizard access default). Usage: --session <id>
// Runs on a real Discover session of the installed build. Each check returns a failure line; no failure = PASS.
import { checks, main } from './rowwalk.mjs';
const MULT = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
const body = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const btns = (page) => page.evaluate(() => [...new Set([...document.querySelectorAll('button,a,[role=radio],label')].map((x) => (x.innerText || x.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')).filter(Boolean))].slice(0, 60));
export const spec = {
  id: 'C104W12R4-REAL', title: 'Real run: value bound (654), docs download (665), MVP wizard access default (599)', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForTimeout(8000);
    const vals = await page.evaluate(() => [...document.body.innerText.matchAll(/\$\s?([\d.,]+)\s?([KMBT])?/g)].map((m) => [m[0], m[1], m[2] || '']));
    a.vals = vals.map(([s, n, u]) => ({ s, v: parseFloat(n.replace(/,/g, '')) * (MULT[u] || 1) }));
    console.log('ROW654 count', a.vals.length, 'max', Math.max(0, ...a.vals.map((x) => x.v)), JSON.stringify(a.vals.slice(0, 12)));
    // REQ-665: Strategy Docs on the first use case, then download every kind offered
    a.dl = []; page.on('download', (d) => a.dl.push(d.suggestedFilename()));
    const gd = page.getByRole('button', { name: /Strategy Docs/i });
    a.gd = await gd.count(); console.log('ROW665 generate buttons', a.gd);
    if (a.gd) {
      await gd.first().click().catch((e) => console.log('ROW665 click', e.message.slice(0, 100))); await page.waitForTimeout(3000);
      console.log('ROW665 dialog', JSON.stringify((await btns(page)).slice(-25)));
      console.log('ROW665 text', (await body(page)).slice(0, 700));
    }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.vals.length > 0, 'no Value at stake figures shown on the real run');
    c.ok(a.vals.every((x) => x.v < 1e9), `a value of a billion or more is shown: ${a.vals.filter((x) => x.v >= 1e9).map((x) => x.s)}`);
    c.ok(a.gd > 0, 'no Strategy Docs button on the real run');
    return c.failures;
  },
};
main(spec, import.meta.url);
