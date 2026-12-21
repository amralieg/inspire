// REQ-067: the money KPI on the built MVP App equals the same figure in SQL (closed periods only, rows with no date excluded, one total per currency), and currencies are never mixed.
// Usage: walkreq067.mjs <name> -- --session <id> --uc-id AI010UC001 --table cat.schema.t --amount col --currency col --date col --warehouse <id> [--kpi <label regex>] [--months 12] [--vp desktop|laptop]
// Screenshots shots/REQ-067_<width>.png (1440 and 1280). The SQL runs through the SQL statements API with the walk token (WALK_HOST).
import { compareMoney, moneySql } from './moneyParity.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'req-067', session: a.session });
const browser = await launch();
for (const k of ['session', 'uc-id', 'table', 'amount', 'currency', 'date', 'warehouse']) if (!a[k]) throw new Error(`--${k} required`);

async function sqlRows() {
  const host = (process.env.WALK_HOST || '').replace(/\/$/, '');
  const token = process.env.WALK_TOKEN || (process.env.WALK_TOKEN_FILE ? (await import('node:fs')).readFileSync(process.env.WALK_TOKEN_FILE, 'utf8').trim() : '');
  const r = await fetch(`${host}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ warehouse_id: a.warehouse, wait_timeout: '50s', statement: moneySql({ table: a.table, amount: a.amount, currency: a.currency, date: a.date, months: a.months || 12 }) }) });
  const j = await r.json();
  if (j.status?.state !== 'SUCCEEDED') throw new Error(`SQL ${j.status?.state || r.status}: ${String(j.status?.error?.message || j.message || '').slice(0, 200)}`);
  return (j.result?.data_array || []).map(([currency, value]) => ({ currency, value: Number(value) }));
}

for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log, theme } = await openContext(browser, { viewport, theme: 'light' });
  const width = viewport === 'desktop' ? 1440 : 1280;
  const m = mark(log); const r = { id: `REQ-067_${width}`, title: 'Money KPI equals the SQL figure, currencies apart', viewport, theme };
  try {
    await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 5000);
    const href = await page.locator('a:has-text("Open App")').first().getAttribute('href', { timeout: 30000 });
    await page.goto(href, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.locator('section.kpis .kpi-v').first().waitFor({ timeout: 90000 });
    await settle(page, 6000);
    const want = new RegExp(a.kpi || 'revenue|sales|amount|value|total|money|cost|spend', 'i');
    const tiles = await page.locator('section.kpis .kpi').evaluateAll((l) => l.map((e) => ({ label: e.querySelector('.kpi-l')?.innerText || '', value: e.querySelector('.kpi-v')?.innerText || '' })));
    const tile = tiles.find((t) => want.test(t.label) && /\d/.test(t.value));
    r.tiles = tiles.map((t) => `${t.label}: ${t.value.slice(0, 60)}`);
    if (!tile) throw new Error(`no money KPI tile matched /${want.source}/; tiles: ${r.tiles.join(' | ').slice(0, 300)}`);
    const rows = await sqlRows();
    const v = compareMoney(tile.value, rows);
    Object.assign(r, { kpi: tile.label, shown: tile.value.slice(0, 120), sql: rows, rag: v.ok ? 'PASS' : 'FAIL', cause: v.problems.join('; ') });
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  r.shot = `shots/REQ-067_${width}.png`;
  await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.error || r.cause || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'PASS';
  console.log(`${r.rag} ${r.id} ${r.error || r.cause || ''} shown=${r.shown || ''} sql=${JSON.stringify(r.sql || [])}`);
  res.rows.push(r); res.save();
  await page.context().close();
}
await browser.close();
process.exit(res.rows.length && res.rows.every((r) => r.rag === 'PASS') ? 0 : 1);
