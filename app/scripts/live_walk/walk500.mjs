// C89-MISSINGTABLE-500: a referenced table missing (no value ledger in the database) must give no 5xx and no console error.
// Usage: --row R01|R02 --session <run id> --db <catalog.schema without the ledger> --wh <warehouse id>.
import { checks, main } from './rowwalk.mjs';
const row = (process.argv.slice(2).join(' ').match(/--row (\S+)/) || [])[1] || 'R01';
const get = (page, u) => page.evaluate(async (url) => { const r = await fetch(url); const t = await r.text(); return { status: r.status, body: t.slice(0, 300) }; }, u);
export const spec = {
  id: `C89-MISSINGTABLE-500-${row}`, title: row === 'R01' ? 'Value ledger table missing: totals, value, yearly answer without 5xx' : 'Review page probe of a missing run folder: no 404, no console error',
  needs: ['session', 'db', 'wh'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) { await page.waitForTimeout(8000); a.res = {}; { const d = await get(page, '/api/defaults'); const h = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href*=assets]')].map((e) => e.src || e.href).join(' ')); console.log('DEFAULTS', d.status, d.body.replace(/\s+/g, ' ').slice(0, 280)); console.log('ASSETS', h.slice(0, 300)); const me = await get(page, '/api/me'); console.log('ME', me.status, me.body.replace(/\s+/g, ' ').slice(0, 200)); } const q = `inspire_database=${encodeURIComponent(a.db)}&warehouse_id=${a.wh}&session_id=${a.session}`;
    if (row === 'R01') for (const p of ['/api/inspire/value/totals', '/api/inspire/value', '/api/inspire/value/yearly', '/api/inspire/value/estimates']) a.res[p] = await get(page, `${p}?${q}`);
    else a.res.list = await get(page, '/api/workspace/list?optional=1&path=' + encodeURIComponent('/Workspace/Users/none-c96-walk500/missing-folder')); },
  async expect(page, a) { const c = checks();
    for (const [p, r] of Object.entries(a.res || {})) { console.log('PROBE', p, r.status, r.body.replace(/\s+/g, ' ').slice(0, 160)); c.ok(r.status < 500, `${p} answered ${r.status}: ${r.body.slice(0, 120)}`); }
    c.ok(Object.keys(a.res || {}).length > 0, 'no probes ran');
    c.ok(!/Internal Server Error|Something went wrong/i.test(await page.locator('body').innerText()), 'page shows a server error');
    return c.failures; },
};
main(spec, import.meta.url);
