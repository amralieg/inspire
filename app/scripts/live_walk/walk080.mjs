// REQ-080: a use case over a 10M-row table builds and the built App's list pages open within the usual time.
// Run against the BUILT use-case App (submit_walk --app <built App URL>); the table comes from the discovery + build of lifecycle.mjs --stop-after L04-build.
// Usage (through submit_walk.py): walk080.mjs walk080 -- --rows 10000000 [--route /#/work] [--max-ms 30000]
// PASS: list rows visible within --max-ms, a list answer carries the capped count (total_more true, total at most the cap), no console error, no 4xx/5xx.
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';

export const USUAL_MS = 30000;
// The list answer of the App shell: { rows, total, total_more }. Pure, so a node test proves the verdict without a browser.
export function listVerdict(lists, { rows, maxMs = USUAL_MS, shownMs }) {
  const f = [];
  if (!lists.length) return ['no list answer with total/total_more was seen'];
  const big = lists.find((l) => l.total_more === true) || lists[0];
  if (Number(rows) > 100000 && big.total_more !== true) f.push(`a ${rows}-row table must answer total_more true, got ${big.total_more} (total ${big.total})`);
  if (big.total_more === true && !(Number(big.total) > 0 && Number(big.total) < Number(rows))) f.push(`capped total ${big.total} is not a cap below ${rows}`);
  if (!(shownMs <= maxMs)) f.push(`list rows took ${shownMs} ms, over ${maxMs} ms`);
  const slow = lists.filter((l) => l.ms > maxMs);
  if (slow.length) f.push(`${slow.length} list answer(s) over ${maxMs} ms (slowest ${Math.max(...slow.map((l) => l.ms))} ms)`);
  return f;
}

export const spec = {
  id: 'REQ-080', title: '10M-row use case: App list pages open in the usual time with a capped count', needs: [],
  route: (a) => a.route || '/',
  async steps(page, a) {
    const lists = (page.__lists = []);
    const t0 = { v: 0 };
    page.on('response', async (r) => {
      if (r.request().method() === 'GET' && !/\/api\//.test(r.url())) return;
      try {
        const j = await r.json(); const hit = j && typeof j === 'object' && ('total_more' in j) ? j : null;
        if (hit) lists.push({ url: new URL(r.url()).pathname, total: hit.total, total_more: hit.total_more, rows: (hit.rows || []).length, ms: Date.now() - t0.v });
      } catch { /* not json */ }
    });
    t0.v = Date.now();
    await page.reload({ waitUntil: 'domcontentloaded' });
    const rowSel = page.locator('table tbody tr, [role=row], [data-row], [data-record-row]');
    await rowSel.first().waitFor({ state: 'visible', timeout: Number(a['max-ms']) || USUAL_MS }).catch(() => {});
    page.__shownMs = Date.now() - t0.v;
    page.__rowsShown = await rowSel.count();
  },
  async expect(page, a) {
    const c = checks();
    c.ok(page.__rowsShown > 0, `no list rows visible after ${page.__shownMs} ms`);
    for (const m of listVerdict(page.__lists || [], { rows: a.rows || 10000000, maxMs: Number(a['max-ms']) || USUAL_MS, shownMs: page.__shownMs })) c.ok(false, m);
    if (a.out) writeFileSync(`${a.out}/REQ-080_timing_${page.viewportSize().width}.json`, JSON.stringify({ shownMs: page.__shownMs, rowsShown: page.__rowsShown, lists: page.__lists }, null, 1));
    return c.failures;
  },
};
main(spec, import.meta.url);
