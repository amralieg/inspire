// REQ-800 lifecycle walk, one phase per serverless submit (each under the 5-min wait limit, REQ-1088).
// Usage: --phase install | goals | vibe | uninstall   --state <dir that survives between submits, a /Workspace folder>
//   install:   served build, setup wizard skipped, both screens; snapshots the inventory (baseline) into --state.
//   goals:     runs journey.mjs --phase start (wizard with goals, launch) with the same args (--tables ...); rows L02.
//   vibe:      --session S --uc U --vibe "text": queues a vibe version on a built use case; snapshots `made` = inventory - baseline.
//   uninstall: --session S --uc U: queues the uninstall, waits up to 4 min for it, then asserts every resource in `made` is gone.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { args, launch, openContext, APP, settle, results } from './walklib.mjs';
import { KINDS, made, leftovers } from './lifecycleLeftovers.mjs';

const a = args(); const out = a.out; const phase = a.phase;
const HOST = (process.env.WALK_HOST || '').replace(/\/$/, ''); const TOKEN = process.env.WALK_TOKEN || '';
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const stateFile = (n) => `${a.state}/${n}`;
const get = async (base, path, init = {}) => { const r = await fetch(base + path, { ...init, headers: { Authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json', ...(init.headers || {}) } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* not json */ } return { status: r.status, json: j, text: t.slice(0, 300) }; };
const names = (r, pick) => (r.status === 200 && r.json ? pick(r.json).filter(Boolean) : null); // null = not readable

// Every resource list an install can leave behind, by name, from the workspace APIs. A kind that cannot be read is null.
export async function inventory() {
  const cat = a.catalog; const sch = a.schema;
  const [apps, jobs, schemas, dash, genie, alerts, folders] = await Promise.all([
    get(HOST, '/api/2.0/apps'), get(HOST, '/api/2.1/jobs/list?limit=100'),
    cat ? get(HOST, `/api/2.1/unity-catalog/schemas?catalog_name=${encodeURIComponent(cat)}`) : { status: 0 },
    get(HOST, '/api/2.0/lakeview/dashboards?page_size=100'), get(HOST, '/api/2.0/genie/spaces?page_size=100'),
    get(HOST, '/api/2.0/sql/alerts'), a.folder ? get(HOST, `/api/2.0/workspace/list?path=${encodeURIComponent(a.folder)}`) : { status: 0 },
  ]);
  const inv = {
    apps: names(apps, (j) => (j.apps || []).map((x) => x.name)), jobs: names(jobs, (j) => (j.jobs || []).map((x) => x.settings?.name)),
    schemas: names(schemas, (j) => (j.schemas || []).map((x) => x.name)), dashboards: names(dash, (j) => (j.dashboards || []).map((x) => x.display_name)),
    genie_spaces: names(genie, (j) => (j.spaces || []).map((x) => x.title)), alerts: names(alerts, (j) => (Array.isArray(j) ? j : j.results || []).map((x) => x.name)),
    folders: names(folders, (j) => (j.objects || []).map((x) => x.path)),
  };
  return { inv, statuses: { apps: apps.status, jobs: jobs.status, schemas: schemas.status, dashboards: dash.status, genie_spaces: genie.status, alerts: alerts.status, folders: folders.status } };
}

if (phase === 'goals') { // reuse the existing journey script: wizard, goals, launch, writes
  const rest = process.argv.slice(2).filter((x, i, l) => !(x === '--phase' || l[i - 1] === '--phase'));
  const r = spawnSync('node', [new URL('./journey.mjs', import.meta.url).pathname, '--phase', 'start', ...rest], { stdio: 'inherit', env: process.env });
  process.exit(r.status ?? 1);
}

mkdirSync(a.state, { recursive: true });
const res = results(out, { walk: `walk800-${phase}`, phase });
const browser = await launch();
const rows = [];
function row(id, title, failures, extra = {}) { const r = { id, title, failures, rag: failures.length ? 'FAIL' : 'PASS', ...extra }; res.rows.push(r); res.save(); note(`${r.rag} ${id} ${failures.join(' | ')}`); rows.push(r); return r; }

if (phase === 'install') {
  for (const viewport of ['desktop', 'laptop']) {
    const ctx = await openContext(browser, { viewport, theme: 'light' }); const f = [];
    await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 4000);
    const assets = await ctx.page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    if (!assets.some((x) => /^index-.*\.js$/.test(x))) f.push('no served index asset');
    const d = await get(APP, '/api/defaults'); if (d.status !== 200) f.push(`/api/defaults ${d.status}`); else if (d.json?.envSkipsSetupWizard !== true) f.push('setup wizard not skipped (envSkipsSetupWizard is not true)');
    if (ctx.page.url().includes('setup')) f.push('landed on setup');
    if (!(await ctx.page.getByRole('button', { name: 'Get Started' }).first().isVisible().catch(() => false))) f.push('Get Started not visible');
    const shot = `shots/L01_install_${viewport}.png`; await ctx.page.screenshot({ path: `${out}/${shot}` });
    row(`L01_${viewport}`, 'Installed App serves, wizard skipped', [...f, ...ctx.log.consoleErrors, ...ctx.log.pageErrors, ...ctx.log.badResponses], { shot, assets, defaultsKeys: Object.keys(d.json || {}) });
    await ctx.context.close();
  }
  const { inv, statuses } = await inventory(); writeFileSync(stateFile('baseline.json'), JSON.stringify(inv)); writeFileSync(stateFile('baseline_status.json'), JSON.stringify(statuses));
  note(`baseline ${JSON.stringify(Object.fromEntries(KINDS.map((k) => [k, inv[k] == null ? 'unreadable' : inv[k].length])))}`);
} else if (phase === 'vibe') {
  for (const k of ['session', 'uc', 'vibe']) if (!a[k]) throw new Error(`--${k} required`);
  const q = `session_id=${encodeURIComponent(a.session)}&use_case_id=${encodeURIComponent(a.uc)}`;
  const f = []; const st = await get(APP, `/api/inspire/implement/status?${q}`); if (st.status !== 200) f.push(`status ${st.status} ${st.text}`);
  const ctxR = await get(APP, `/api/inspire/implement/context?${q}`); if (ctxR.status !== 200) f.push(`context ${ctxR.status}`);
  let sub = null;
  if (!f.length) {
    const spec = { ...(ctxR.json?.spec || ctxR.json?.latest?.spec_json || {}), vibes: a.vibe };
    sub = await get(APP, `/api/inspire/implement/submit?${q}`, { method: 'POST', body: JSON.stringify({ inspire_database: a.db, warehouse_id: a.warehouse, spec }) });
    if (sub.status !== 200) f.push(`submit ${sub.status} ${sub.text}`);
  }
  row('L03_vibe', 'Vibe adds a feature: version queued', f, { submit: sub && { status: sub.status, spec_version: sub.json?.spec_version } });
  const { inv } = await inventory(); const base = JSON.parse(readFileSync(stateFile('baseline.json'), 'utf8'));
  writeFileSync(stateFile('made.json'), JSON.stringify(made(base, inv)));
} else if (phase === 'uninstall') {
  for (const k of ['session', 'uc']) if (!a[k]) throw new Error(`--${k} required`);
  const q = `session_id=${encodeURIComponent(a.session)}&use_case_id=${encodeURIComponent(a.uc)}`;
  const f = []; const un = await get(APP, `/api/inspire/implement/uninstall-one?${q}`, { method: 'POST', body: JSON.stringify({ inspire_database: a.db, warehouse_id: a.warehouse }) });
  if (un.status !== 200) f.push(`uninstall-one ${un.status} ${un.text}`);
  let last = '';
  for (let i = 0; !f.length && i < 16; i++) { // up to 4 min; a longer uninstall is reported as WAITING by the caller, never a PASS
    const s = await get(APP, `/api/inspire/implement/status?${q}`); last = JSON.stringify(s.json?.status || s.json?.latest?.status || '');
    if (/uninstalled|succeeded|success|failed|error/i.test(last)) break; await new Promise((r) => setTimeout(r, 15000));
  }
  if (!f.length && !/uninstalled|succeeded|success/i.test(last)) f.push(`uninstall not finished in 4 min: ${last}`);
  row('L04_uninstall_ran', 'Uninstall version completes', f, { uninstall: un.json, last });
  const m = JSON.parse(readFileSync(stateFile('made.json'), 'utf8')); const { inv, statuses } = await inventory();
  const left = leftovers(m, inv); writeFileSync(`${out}/inventory_after.json`, JSON.stringify({ made: m, after: inv, statuses }, null, 1));
  const none = KINDS.every((k) => (m[k] || []).length === 0);
  row('L05_nothing_left', 'Uninstall leaves no App, job, schema, folder, alert, dashboard or Genie space', [...left, ...(none ? ['made list is empty: nothing was recorded to check (vibe phase did not snapshot a build)'] : [])], { made: m });
} else throw new Error('--phase install|goals|vibe|uninstall');

res.save(); await browser.close(); process.exit(rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
