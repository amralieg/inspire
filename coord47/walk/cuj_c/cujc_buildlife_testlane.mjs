// WS-CUJ-C buildlife testlane: C47-CUJ-C21 = REQ-800 generated-App test lane end to end (REQ-801 failure options, REQ-802 bulk undeploy, REQ-AUD-09).
// One phase per run; the destructive ones (uninstall, bulk) are separate and run LAST. Only our own c47c_ MVPs (rule 2).
//   --phase install   --session S --mvp "<use case title>" [--appname c47c-..] [--watch MIN]   child cujc_setup31 build (rule 7: failure email cleared) + card/App/job rows
//   --phase run       --session S --mvp M    App opens (6 cells), Runs lists runs, Run now -> job run SUCCESS (first cell)
//   --phase goals     --session S --mvp M    latest version not vibe_not_met, every checklist requirement met (6 cells), child cujc_vibe check
//   --phase vibe      --session S --mvp M --ask "<feature+UI ask>" [--ask2 ..] [--previous keep|remove] [--expect REGEX]   child cujc_vibe vibe, wait next version, App still opens/runs
//   --phase failcheck --session S --mvp M    REQ-801: failed App offers options + Report issue (NOT-RUN when our App is not failed; failure cannot be forced from the UI)
//   --phase uninstall --session S --mvp M    child cujc_lifecycle uninstall, then verify nothing is left (6 cells)
//   --phase bulk      --session S --ucs "c47c_a|c47c_b"   REQ-802: child cujc_lifecycle bulk (dialog only ours), then each is Uninstalled
// Every row: one shot shots/<ROWID>_<viewport>_<theme>.png, own console/page/4xx-5xx slice, one RAG. Nothing is filtered out. Child rows are folded in as <child>.<id>.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out || process.env.WALK_OUT || '.';
const phase = a.phase || 'run';
const session = String(a.session || '');
const mvp = String(a.mvp || '');
const res = results(out, { walk: `cujc-buildlife-testlane-${phase}`, phase, session, mvp });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const ALL = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t]));
const CELLS = a.matrix === '0' ? [['desktop', 'light']] : ALL;
const DONE = ['ready', 'ready_with_warnings'];
const visible = (loc, ms = 20000) => loc.first().waitFor({ state: 'visible', timeout: ms });
const text = (p) => p.locator('body').innerText();
const guardOwn = (n) => { if (!String(n).startsWith('c47c_') && a.allow_unprefixed !== '1') throw new Error(`refusing: "${n}" is not a c47c_ own use case (rule 2)`); };
if (['uninstall', 'vibe', 'bulk'].includes(phase)) (phase === 'bulk' ? String(a.ucs || '').split('|') : [mvp]).forEach(guardOwn);
const browser = await launch();

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const b0 = ctx.bodies.length; const am = ctx.alog ? mark(ctx.alog) : null;
  const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await (ctx.app && !ctx.app.isClosed() && opts.shotApp ? ctx.app : page).screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (am) { const s = since(ctx.alog, am); for (const k of Object.keys(s)) r[k] = [...r[k], ...s[k].map((x) => `[App] ${x}`)]; }
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.rag === 'FAIL') r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save(); note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length} ${r.detail || ''}`);
  return r;
}

// Run an existing walk as a child and fold its rows into ours (reuse, not copy).
async function child(script, argv, sub) {
  const dir = `${out}/${sub}`; mkdirSync(dir, { recursive: true });
  note(`child ${script} ${argv.filter((x) => !String(x).startsWith('--out')).join(' ').slice(0, 200)}`);
  await new Promise((ok) => spawn(process.execPath, [new URL(script, import.meta.url).pathname, '--out', dir, ...argv], { stdio: 'inherit', env: process.env }).on('close', ok));
  let r = null; try { r = JSON.parse(readFileSync(`${dir}/results.json`, 'utf8')); } catch { /* none */ }
  if (!r) { res.rows.push({ id: `${sub}.missing`, title: `${script} wrote no results.json`, rag: 'FAIL', error: 'child produced no results' }); res.save(); return null; }
  for (const x of r.rows) res.rows.push({ ...x, id: `${sub}.${x.id}`, shot: x.shot ? `${sub}/${x.shot}` : x.shot, child: script });
  res.save(); return r;
}

// Home > Get Started > Open run > 04 Build > the use case (journey clicks, as cujc_appassets toBuild + cujc_vibe toMvp).
async function toMvp(ctx, name = mvp, id = 'T01_build') {
  const { page } = ctx;
  if (!ctx.hooked) { ctx.hooked = true; page.on('response', (r) => { if (/\/implement\/status\?/.test(r.url()) && r.ok()) ctx.statusUrl = r.url().replace(APP, ''); }); }
  ctx.statusUrl = null;
  return row(ctx, id, `Home > Get Started > Open run > Build > ${name}`, async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    const btns = page.getByRole('button', { name: /^Open run / }); const n = await btns.count(); let opened = false;
    for (let i = 0; i < n && !opened; i++) { await btns.nth(i).click(); await settle(page, 3000); if (!session || page.url().includes(session)) opened = true; else { await page.goBack(); await settle(page, 2000); } }
    if (!opened) throw new Error(`no Open run button leads to session ${session} (${n} buttons)`);
    await page.getByRole('button', { name: /^04 Build$/ }).first().click(); await settle(page, 4000);
    const item = page.locator('nav[aria-label="Use cases"] button', { hasText: name }).first();
    if (!(await item.count())) for (const b of await page.locator('[data-build-run]').all()) { await b.click(); await settle(page, 3000); if (await item.count()) break; }
    await item.click(); await settle(page, 4000);
    await visible(page.locator('[data-implement-actions], [data-use-case-pane]'));
    for (let k = 0; k < 20 && !ctx.statusUrl; k++) await page.waitForTimeout(1000);
    if (!ctx.statusUrl) throw new Error('the Build page made no /implement/status request');
  });
}
const getStatus = (ctx) => ctx.statusUrl ? ctx.page.evaluate(async (u) => { const r = await fetch(u); return r.ok ? r.json() : { error: r.status }; }, ctx.statusUrl) : Promise.resolve({ error: 'no status url' });
async function waitStatus(ctx, pred, minutes) {
  let st = null; const t1 = Date.now();
  while (Date.now() - t1 < minutes * 60000) { st = await getStatus(ctx); if (pred(st)) return st; await ctx.page.waitForTimeout(30000); }
  return st;
}
const uiRunStates = (st) => (st?.runs?.runs || []).map((r) => r.state);
const ACTIVE = /RUNNING|PENDING|QUEUED|BLOCKED|TERMINATING|WAITING/i;

async function openApp(ctx, url) {
  const p = await ctx.context.newPage(); p.setDefaultTimeout(20000);
  const alog = { consoleErrors: [], pageErrors: [], badResponses: [], failedRequests: [] }; const host = new URL(url).host;
  p.on('console', (m) => { if (m.type() === 'error') alog.consoleErrors.push(m.text().slice(0, 300)); });
  p.on('pageerror', (e) => alog.pageErrors.push(e.message.slice(0, 300)));
  p.on('response', (r) => { const u = new URL(r.url()); if (u.host === host && r.status() >= 400) alog.badResponses.push(`${r.status()} ${r.request().method()} ${u.pathname}`); });
  ctx.alog = alog; ctx.app = p;
  const resp = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(p, 6000);
  return { p, status: resp ? resp.status() : 0 };
}
async function goSection(p, name) {
  await p.getByRole('button', { name: /, menu$/ }).first().click().catch(() => {}); await settle(p, 800);
  await p.getByRole('menuitem', { name }).or(p.getByRole('link', { name })).or(p.getByRole('button', { name })).first().click(); await settle(p, 3000);
}

// App rows shared by run, vibe and goals-after-vibe. P = id prefix; runNow only in the first cell (it starts a real job run of our own MVP).
async function appRows(ctx, P, { runNow, expect }) {
  const st = await getStatus(ctx); const url = st?.app_status?.url;
  let ap = null;
  await row(ctx, `${P}10_open`, 'Generated App opens (2xx) and renders content', async () => {
    if (!url) throw new Error(`no App url in status: ${JSON.stringify(st?.app_status || st).slice(0, 200)}`);
    const o = await openApp(ctx, url); ap = o.p; const body = (await text(ap)).trim();
    return { detail: `http ${o.status} chars=${body.length} state=${st.app_status.app_state}/${st.app_status.deployment_state}`, rag: o.status < 400 && body.length > 40 ? 'PASS' : 'FAIL' };
  }, { shotApp: true });
  if (!ap) return;
  if (expect) await row(ctx, `${P}11_feature`, `The asked feature shows in the App (/${expect}/i)`, async () => {
    const t = (await text(ap)); const hit = new RegExp(expect, 'i').test(t);
    return { detail: hit ? 'found on the first page' : `not on the first page: ${t.slice(0, 160).replace(/\n+/g, ' / ')}`, rag: hit ? 'PASS' : 'FAIL' };
  }, { shotApp: true });
  await row(ctx, `${P}12_runs`, 'Runs section lists the MVP job runs; none failed', async () => {
    await goSection(ap, /^Runs?$/); const states = uiRunStates(st);
    return { detail: `runs=${states.length} states=${[...new Set(states)].join(',')}`, rag: states.length && !states.some((s) => /FAIL|ERROR|CANCEL|TIMEDOUT/i.test(s)) ? 'PASS' : 'FAIL' };
  }, { shotApp: true });
  if (runNow) await row(ctx, `${P}13_run_now`, 'Run now starts a job run that ends SUCCESS (jobs work)', async () => {
    const before = new Set((st.runs?.runs || []).map((r) => String(r.run_id)));
    await ap.locator('[data-runs-now] button').first().click(); await settle(ap, 3000);
    const s2 = await waitStatus(ctx, (s) => { const nr = (s.runs?.runs || []).filter((r) => !before.has(String(r.run_id))); return nr.length && !nr.some((r) => ACTIVE.test(r.state)); }, 40);
    const nr = (s2.runs?.runs || []).filter((r) => !before.has(String(r.run_id)));
    return { detail: `new runs: ${nr.map((r) => `${r.run_id}:${r.state}`).join(' ') || 'none'}`, rag: nr.length && nr.every((r) => r.state === 'SUCCESS') ? 'PASS' : 'FAIL' };
  }, { shotApp: true, settle: 2000 });
  await ap.close().catch(() => {}); ctx.app = null; ctx.alog = null;
}

async function goalRows(ctx, P) {
  const { page } = ctx;
  await row(ctx, `${P}20_status`, 'Latest version is built, not held as vibe_not_met; failure email empty (rule 7)', async () => {
    const st = await getStatus(ctx); const l = st?.latest; const fe = l?.spec_json?.schedule?.failure_emails;
    return { detail: `status=${l?.status} v${l?.spec_version} failure_emails=${JSON.stringify(fe ?? null)}`, rag: DONE.includes(l?.status) && Array.isArray(fe) && fe.length === 0 ? 'PASS' : 'FAIL' };
  });
  await row(ctx, `${P}21_goals`, 'Every checklist requirement of the latest version is met (goals achieved)', async () => {
    if (!(await page.getByRole('button', { name: /History/ }).count())) { await page.getByRole('button', { name: /Add or change features/ }).first().click(); await settle(page, 2500); } await page.getByRole('button', { name: /History/ }).first().click(); await settle(page, 1500);
    const reqs = await page.locator('[data-requirement]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-requirement')}: ${e.innerText.replace(/\s+/g, ' ').slice(0, 120)}`));
    const heads = await page.locator('[data-checklist-headline]').allInnerTexts();
    const bad = reqs.filter((r) => !r.startsWith('met:'));
    return { detail: `requirements=${reqs.length} not_met=${bad.length} heads=${heads.join(' | ').slice(0, 200)}`, reqs, rag: reqs.length && !bad.length ? 'PASS' : 'FAIL' };
  });
}

async function cells(fn, list = CELLS) {
  for (const [viewport, theme] of list) {
    const ctx = await openContext(browser, { viewport, theme }); ctx.viewport = viewport; ctx.theme = theme; ctx.bodies = [];
    ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
    try { await fn(ctx, list[0][0] === viewport && list[0][1] === theme); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); res.rows.push({ id: 'CELL_crash', title: `cell crashed`, viewport, theme, rag: 'FAIL', error: e.message.slice(0, 300) }); res.save(); }
    await ctx.context.close();
  }
}
const need = (...k) => { for (const x of k) if (!a[x] && !{ session, mvp }[x]) throw new Error(`--${x} is required for --phase ${phase}`); };

if (phase === 'install') {
  need('session', 'mvp');
  await child('cujc_setup31.mjs', ['--phase', 'build', '--session', session, '--title', mvp, '--submit', '--watch', String(a.watch || 60), ...(a.appname ? ['--appname', a.appname] : [])], 'install');
  await cells(async (ctx) => {
    await toMvp(ctx, mvp, 'L01_build');
    await row(ctx, 'L02_card', 'Build card: built (ready), App link, job link, App state not failed', async () => {
      // gate5: a slow build (agent retries) was still filling when the child's --watch ended; wait for it to finish, bounded (--l02wait minutes, default 45), before judging the card.
      const ended = (s) => DONE.includes(s?.latest?.status) || /fail|cancel|stopp|error/i.test(String(s?.latest?.status));
      const st = await waitStatus(ctx, ended, Number(a.l02wait || 45)); const l = st?.latest; const as = st?.app_status;
      const links = await ctx.page.locator('[data-card-asset]').evaluateAll((e) => e.map((x) => x.getAttribute('data-card-asset')));
      return { detail: `status=${l?.status} v${l?.spec_version} job=${l?.job_id || 'none'} app=${as?.ok ? `${as.name} ${as.app_state}/${as.deployment_state}` : `NOT OK ${as?.error}`} assets=${links.join(',')}`, rag: DONE.includes(l?.status) && l?.job_id && as?.ok && !/FAIL|CRASH|ERROR/i.test(`${as.app_state} ${as.deployment_state}`) ? 'PASS' : 'FAIL' };
    });
  });
} else if (phase === 'run') {
  need('session', 'mvp');
  await cells(async (ctx, first) => { await toMvp(ctx); await appRows(ctx, 'R', { runNow: first }); });
} else if (phase === 'goals') {
  need('session', 'mvp');
  await child('cujc_vibe.mjs', ['--phase', 'check', '--mvp', mvp], 'goalsvibe');
  await cells(async (ctx) => { await toMvp(ctx); await goalRows(ctx, 'G'); });
} else if (phase === 'vibe') {
  need('session', 'mvp', 'ask');
  let before = null;
  await cells(async (ctx) => { await toMvp(ctx, mvp, 'W00_build'); before = (await getStatus(ctx))?.latest?.spec_version ?? null; }, [['desktop', 'light']]);
  await child('cujc_vibe.mjs', ['--phase', 'vibe', '--mvp', mvp, '--ask', a.ask, ...(a.ask2 ? ['--ask2', a.ask2] : []), '--previous', a.previous || 'keep'], 'vibe');
  await cells(async (ctx, first) => {
    await toMvp(ctx, mvp, 'W01_build');
    if (first) await row(ctx, 'W02_next_version', 'The vibe version finishes built (ready)', async () => {
      const st = await waitStatus(ctx, (s) => DONE.includes(s?.latest?.status) && (s.latest.spec_version || 0) > (before || 0), 60);
      return { detail: `before=v${before} now=${st?.latest?.status} v${st?.latest?.spec_version}`, rag: DONE.includes(st?.latest?.status) && st.latest.spec_version > before ? 'PASS' : 'FAIL' };
    }, { settle: 2000 });
    await goalRows(ctx, 'W');
    await appRows(ctx, 'W', { runNow: first, expect: a.expect });
  });
} else if (phase === 'failcheck') {
  need('session', 'mvp');
  await cells(async (ctx) => {
    await toMvp(ctx, mvp, 'F01_build');
    await row(ctx, 'F02_options', 'REQ-801: a failed App offers options and a Report issue (NOT-RUN when our App is not failed)', async () => {
      const st = await getStatus(ctx); const as = st?.app_status; const failed = as?.ok && /FAIL|CRASH|ERROR/i.test(`${as.app_state} ${as.deployment_state}`);
      if (!failed) return { detail: `our App is ${as?.ok ? `${as.app_state}/${as.deployment_state}` : `not ok (${as?.error})`}: no failure to show; no way to force one from the UI`, rag: 'NOT-RUN' };
      const body = await text(ctx.page); const opts = /What you can do/.test(body) && /Report issue/.test(body);
      if (opts) { await ctx.page.getByRole('button', { name: /Report issue/ }).first().click(); await settle(ctx.page, 2000); }
      return { detail: `options=${opts}`, rag: opts ? 'PASS' : 'FAIL' };
    });
  });
} else if (phase === 'uninstall') {
  need('session', 'mvp');
  await child('cujc_lifecycle.mjs', ['--phase', 'uninstall', '--session', session, '--uc', mvp], 'uninstall');
  await cells(async (ctx) => {
    await toMvp(ctx, mvp, 'U01_build');
    const st0 = await waitStatus(ctx, (s) => s?.latest?.status === 'uninstalled', 20);
    await row(ctx, 'U02_state', 'Latest version is Uninstalled; nothing reported as not removed', async () => {
      const l = st0?.latest; const vis = await ctx.page.locator('[data-uninstalled], [data-uninstalled-version]').count();
      return { detail: `status=${l?.status} v${l?.spec_version} not_removed="${l?.status_message || ''}" uninstalled_marker=${vis}`, rag: l?.status === 'uninstalled' && !l.status_message && vis ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'U03_app_gone', 'The App is gone (status says it no longer exists) and its URL does not serve', async () => {
      const as = st0?.app_status; const url = as?.url || (st0?.history || []).map((h) => h.app_url).find(Boolean);
      const r = url ? await ctx.context.request.get(url, { maxRedirects: 3 }).catch((e) => ({ status: () => `ERR ${e.message.slice(0, 60)}` })) : null;
      const served = r && /^2/.test(String(r.status()));
      return { detail: `app_status=${JSON.stringify(as).slice(0, 160)} url_http=${r ? r.status() : 'no url known'}`, rag: as?.ok === false && !served ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'U04_no_runs', 'No job run is still active; the job is gone or idle', async () => {
      const rs = st0?.runs; const act = uiRunStates(st0).filter((s) => ACTIVE.test(s));
      return { detail: `runs_ok=${rs?.ok} error=${rs?.error || ''} runs=${uiRunStates(st0).length} active=${act.length}`, rag: !act.length ? 'PASS' : 'FAIL' };
    });
    await row(ctx, 'U05_card_clean', 'Build card offers no App/dashboard/Genie links and says Build again', async () => {
      const links = await ctx.page.locator('[data-card-asset]').evaluateAll((e) => e.map((x) => x.getAttribute('data-card-asset')));
      const live = await ctx.page.locator('a[href*="databricksapps.com"]').count();
      return { detail: `asset_links=${links.join(',') || 'none'} app_links=${live}`, rag: !links.length && !live ? 'PASS' : 'FAIL' };
    });
  });
} else if (phase === 'bulk') {
  const names = String(a.ucs || '').split('|').map((s) => s.trim()).filter(Boolean);
  if (names.length < 2) throw new Error('--ucs needs 2+ c47c_ names');
  await child('cujc_lifecycle.mjs', ['--phase', 'bulk', '--session', session, '--ucs', names.join('|')], 'bulk');
  await cells(async (ctx) => {
    for (const [i, n] of names.entries()) {
      await toMvp(ctx, n, `B${i}1_build`);
      await row(ctx, `B${i}2_uninstalled`, `REQ-802: ${n} is Uninstalled after the bulk undeploy`, async () => {
        const st = await waitStatus(ctx, (s) => s?.latest?.status === 'uninstalled', 20);
        return { detail: `status=${st?.latest?.status} app_ok=${st?.app_status?.ok}`, rag: st?.latest?.status === 'uninstalled' && st?.app_status?.ok === false ? 'PASS' : 'FAIL' };
      });
    }
  });
} else throw new Error(`unknown --phase ${phase}`);
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
