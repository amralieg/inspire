// REQ-634: the generated App (T-APP-01..05, T-USE-01..05), its dashboard (T-DASH-01) and the Genie space each load with data and no visual defect.
// Usage: --genapp <generated App URL> [--dash <dashboard URL or id> --warehouse <SQL warehouse id>] [--genie <Genie space URL>] [--alert <alert id>]. The walk token must be allowed on the generated App. Routes are absolute: spec.route returns the App path.
// --dash runs every dataset query through the API (needs --warehouse; WALK_HOST + WALK_TOKEN) and opens the published page; --genie opens the space page; --alert reads the alert and its schedule through the API.
import { checks, main } from './rowwalk.mjs';
import { openScreen, EMPTY_STATE } from './openScreen.mjs';
import { walkSqlExecutor } from './walkSql.mjs';
export const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|undefined|NaN|\[object Object\])/;
const HOST = () => (process.env.WALK_HOST || '').replace(/\/$/, '');
const defaultApi = async (path, init = {}) => { const r = await fetch(HOST() + path, { ...init, headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}`, 'Content-Type': 'application/json' } }); let j = null; try { j = await r.json(); } catch { /* not json */ } return { status: r.status, j }; };
const ERR_TILE = /Error|failed to load|Unable to render|doesn.t exist/i;
// REQ-1146: a dataset's :keyword parameters take their stored default (an empty or dropped MULTI list is an empty array, a missing RANGE is NULL),
// the same binding the agent's implement_dashboard_check_sql applies, so the statement API never sees an unbound parameter.
export function boundSql(dataset) {
  let sql = Array.isArray(dataset.queryLines) ? dataset.queryLines.join('') : dataset.query || '';
  for (const p of dataset.parameters || []) {
    const kw = String(p.keyword || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), chosen = p.defaultSelection || {};
    if (p.complexType === 'RANGE') {
      const days = {}; for (const e of ['min', 'max']) days[e] = String(chosen.range?.[e]?.value || '');
      const all = days.min && days.max, edge = (e) => (all ? `DATE'${days[e]}'` : 'CAST(NULL AS DATE)');
      for (const e of ['min', 'max']) sql = sql.replace(new RegExp(`:${kw}\\.${e}\\b`, 'g'), () => edge(e));
      sql = sql.replace(new RegExp(`:${kw}\\b`, 'g'), () => (all ? `named_struct('min', ${edge('min')}, 'max', ${edge('max')})` : 'CAST(NULL AS STRUCT<min: DATE, max: DATE>)'));
    } else {
      const values = (chosen.values?.values || []).map((v) => `'${String(v.value).replace(/'/g, "''")}'`).join(', ');
      sql = sql.replace(new RegExp(`:${kw}\\b`, 'g'), () => `CAST(array(${values}) AS ARRAY<STRING>)`);
    }
  }
  return sql;
}
// T-DASH-01: the dashboard's datasets all run and return rows, and the published page shows no error tile. a.api is injectable for the dry run.
export async function dashFailures(page, a, api = a.api || defaultApi) {
  const f = []; const id = (/dashboards(?:v3)?\/([^/?#]+)/.exec(a.dash) || [])[1] || a.dash;
  if (!a.warehouse) f.push('T-DASH-01: --warehouse is required to run the dashboard datasets');
  const d = await api(`/api/2.0/lakeview/dashboards/${id}`); const ds = JSON.parse(d.j?.serialized_dashboard || '{}').datasets || [];
  if (d.status !== 200) f.push(`T-DASH-01: dashboard read http ${d.status}`);
  if (d.status === 200 && !ds.length) f.push('T-DASH-01: dashboard has no datasets');
  const sql = a.sql || walkSqlExecutor({ warehouse: a.warehouse }).sql;
  if (a.warehouse) for (const s of ds) { const q = boundSql(s);
    const r = await sql(`SELECT * FROM (${q.replace(/;\s*$/, '')}) LIMIT 5`);
    const n = r.rows.length; if (r.state !== 'SUCCEEDED' || !n) f.push(`T-DASH-01: dataset "${s.displayName || s.name}" ${r.state}, ${n} rows ${r.error.slice(0, 120)}`.trim()); }
  const url = /^https?:/.test(a.dash) ? a.dash : `${HOST()}/dashboardsv3/${id}/published`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(Number(a.dashWait) || 20000);
  const e = ERR_TILE.exec(await page.locator('body').innerText()); if (e) f.push(`T-DASH-01: dashboard page shows error tile text "${e[0]}"`);
  return f;
}
// ALERT: the alert exists and has a schedule.
export async function alertFailures(a, api = a.api || defaultApi) {
  let r = await api(`/api/2.0/sql/alerts/${a.alert}`); if (r.status !== 200) r = await api(`/api/2.0/alerts/${a.alert}`);
  const sched = r.j?.schedule || r.j?.options?.schedule;
  return [...(r.status !== 200 ? [`ALERT: read http ${r.status}`] : []), ...(r.status === 200 && !sched ? ['ALERT: no schedule'] : [])];
}
// Genie space page: opens with text and no defect.
export async function genieFailures(page, a) {
  await page.goto(a.genie, { waitUntil: 'domcontentloaded', timeout: 90000 }); await page.waitForTimeout(Number(a.genieWait) || 8000);
  const t = (await page.locator('body').innerText()).trim(); const m = BAD.exec(t) || ERR_TILE.exec(t);
  return [...(t.length < 40 ? ['GENIE: space page is (nearly) empty'] : []), ...(m ? [`GENIE: space page shows "${m[0]}"`] : [])];
}
export const ROWS = { R03: 'dash', R04: 'dash', R05: 'genie', R06: 'alert' };
export const spec = {
  id: 'REQ-634', title: 'Generated App loads with data, no defect', needs: ['genapp'],
  route: () => '/#/home',
  async steps(page, a) { await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000); },
  async expect(page, a = {}) {
    const c = checks();
    await openScreen(page); // a generated App lands in Genie full-screen with no table: switch to Screen before counting rows
    const body = (await page.locator('body').innerText()).trim();
    c.ok(body.length > 100, 'generated App page is (nearly) empty');
    const m = BAD.exec(body); c.ok(!m, `visual defect text "${m && m[0]}" on the page`);
    c.ok(await page.locator('table tr:visible, [role=row]:visible, [role=listitem]:visible, li:visible, canvas:visible, svg:visible').count() > 3, 'no records, list or chart: the App shows no data');
    const e = EMPTY_STATE.exec(body); c.ok(!e, `empty-state text "${e && e[0]}" on the page`);
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll');
    c.ok(await page.getByRole('button').count() + await page.getByRole('link').count() > 0, 'nothing to click');
    // Every nav item opens without error text (T-APP-02); never clicks record actions.
    const nav = page.locator('[data-mode]:visible, nav a:visible, nav button:visible, [role=tab]:visible, aside a:visible, aside button:visible');
    for (let i = 0, n = Math.min(await nav.count(), 12); i < n; i++) {
      const el = nav.nth(i); const name = ((await el.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ').slice(0, 40); if (!name) continue;
      await el.click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(1500);
      const nb = BAD.exec(await page.locator('body').innerText()); c.ok(!nb, `nav item "${name}" shows "${nb && nb[0]}"`);
    }
    if (a.dash) c.failures.push(...await dashFailures(page, a));
    if (a.alert) c.failures.push(...await alertFailures(a));
    if (a.genie) c.failures.push(...await genieFailures(page, a));
    for (const [r, k] of Object.entries(ROWS)) if (a[k]) console.log(`WALK ${r} ${k} ${c.failures.length ? 'checked, see failures' : 'PASS'}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
