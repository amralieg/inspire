// c104w63r1 probe: list the sessions the installed App holds (id, name, use case count), so the docs walk can open a real, non-demo run.
// Usage: --out <dir>
const lib = await import('./walklib.mjs');
const a = lib.args();
const res = lib.results(a.out, { walk: 'c104w63probe', title: 'sessions the App holds' });
const browser = await lib.launch();
const { context, page } = await lib.openContext(browser, { viewport: 'desktop', theme: 'light' });
let body = null;
page.on('response', async (r) => { if (/\/api\/inspire\/sessions\?/.test(r.url()) && r.status() === 200 && !body) body = await r.json().catch(() => null); });
await page.goto(`${lib.APP}/#/review`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await lib.settle(page, 8000);
const list = (body?.sessions || []).map((s) => ({ id: s.session_id, st: s.processing_status, pct: s.completed_percent, name: s.business_name, uo: JSON.stringify(s.usecase_overview).slice(0, 120), mayEdit: s.mayEdit, db: s.inspire_database_name }));
console.log('SESSIONS', list.length, JSON.stringify(list.slice(0, 20)));
console.log('KEYS', JSON.stringify(Object.keys((body?.sessions || [{}])[0] || {})));
res.rows.push({ id: 'PROBE', rag: 'PASS', failures: [] });
res.save();
await context.close(); await browser.close();
