// REQ-067: the money KPI on the built MVP App equals its own definition (the App's stored page: dataset, expression, default filters) run in SQL on the source tables, and currencies are never mixed.
// Usage: walkreq067.mjs <name> -- --session <id> --uc-id AI010UC001 --warehouse <id> [--kpi <label regex>] [--vp desktop|laptop]
// Screenshots shots/REQ-067_<width>.png (1440 and 1280). The SQL runs through the SQL statements API with the walk token (WALK_HOST).
import { compareMoney, kpiSpec, kpiFigure } from './moneyParity.mjs';
import { args, launch, openContext, settle, ackMvpNotice, results, mark, since, APP } from './walklib.mjs';
import { walkSqlExecutor } from './walkSql.mjs';
import { kpiTiles, KPI_READY } from './kpiTiles.mjs';
import { resolveFromApp } from './rowwalk.mjs';
import { openScreen } from './openScreen.mjs';

const a = args();
await resolveFromApp(a, ['session', 'uc-id', 'mvp-url']);
const res = results(a.out, { walk: 'req-067', session: a.session });
const browser = await launch();
for (const k of ['session', 'uc-id', 'warehouse']) if (!a[k]) throw new Error(`--${k} required`);

async function sqlRows(appUrl, label) {
  const host = (process.env.WALK_HOST || '').replace(/\/$/, '');
  const token = process.env.WALK_TOKEN || (process.env.WALK_TOKEN_FILE ? (await import('node:fs')).readFileSync(process.env.WALK_TOKEN_FILE, 'utf8').trim() : '');
  const get = async (path) => { const r = await fetch(`${host}${path}`, { headers: { Authorization: `Bearer ${token}` } }); if (!r.ok) throw new Error(`GET ${path.split('?')[0]}: http ${r.status}`); return r.json(); };
  const { page, kpi } = await kpiSpec(get, appUrl, label);
  const run = walkSqlExecutor({ warehouse: a.warehouse, host, token });
  return kpiFigure(async (statement) => {
    const r = await run.sql(statement);
    if (r.state !== 'SUCCEEDED') throw new Error(`SQL ${r.state}: ${r.error.slice(0, 200)}`);
    return r.rows;
  }, page, kpi);
}

for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log, theme } = await openContext(browser, { viewport, theme: 'light' });
  const width = viewport === 'desktop' ? 1440 : 1280;
  const m = mark(log); const r = { id: `REQ-067_${width}`, title: 'Money KPI equals the SQL figure, currencies apart', viewport, theme };
  try {
    let href = a['mvp-url'];
    if (!href) {
      await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await settle(page, 5000);
      href = await page.locator('a:has-text("Open App")').first().getAttribute('href', { timeout: 30000 });
    }
    await page.goto(href, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.locator('[data-mvp-notice]').first().waitFor({ timeout: 15000 }).catch(() => {});
    await ackMvpNotice(page);
    await openScreen(page);
    await page.locator(KPI_READY).first().waitFor({ timeout: 90000 });
    await settle(page, 6000);
    const want = new RegExp(a.kpi || 'revenue|sales|amount|value|total|money|cost|spend', 'i');
    const tiles = await kpiTiles(page);
    const tile = tiles.find((t) => want.test(t.label) && /\d/.test(t.value));
    r.tiles = tiles.map((t) => `${t.label}: ${t.value.slice(0, 60)}`);
    if (!tile) throw new Error(`no money KPI tile matched /${want.source}/; tiles: ${r.tiles.join(' | ').slice(0, 300)}`);
    const rows = await sqlRows(href, tile.label);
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
