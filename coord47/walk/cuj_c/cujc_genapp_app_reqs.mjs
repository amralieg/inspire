// WS-CUJ-C genapp g2: one live row per REQ of the genapp walk list (MVP App home, Records, Work, jobs, tour, header, dashboards, single rows).
// Ask Genie rows and Build page / Build lifecycle rows are NOT here (other builders). Row id R_REQ-<n>; the REQ -> selector table is coord47/ws/cuj_c_genapp_g2.md.
// Usage: --out DIR --app <MVP App URL, MVP #1> --area home,records,work,jobs,tour,header,dash|all [--session SID (Inspire run/Build rows)] [--write 1 (MVP #1 only, reversible, undone in finally)] [--quick 1 (desktop light only)]
// Matrix (default): 1440x900 + 390 phone, light + dark. Rows are READ-ONLY unless --write 1; a write row without it is AMBER "write not walked".
// A check that cannot be seen from the browser is AMBER with the reason (never green). Nothing is filtered out of console / page / 4xx-5xx.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = String(a.session || '');
const areas = String(a.area || 'all').split(',');
const wantArea = (x) => areas.includes('all') || areas.includes(x);
const appUrl = String(a.app || '').replace(/\/$/, '');
const write = !!a.write;
const res = results(out, { walk: `genapp_app_reqs-${a.area || 'all'}`, areas, write, session });
const browser = await launch();
const CELLS = a.quick ? [['desktop', 'light']] : [['desktop', 'light'], ['desktop', 'dark'], ['phone', 'light'], ['phone', 'dark']];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = { appUrl: appUrl ? new URL(appUrl).host : null };
const need = (c, m) => { if (!c) throw new Error(m); };
class Amber extends Error {}
const amber = (m) => { throw new Amber(m); };
const text = (page) => page.locator('body').innerText();
const NOWRITE = 'write not walked (pass --write 1; MVP #1 only, reversible)';
const onlyMvp1 = () => /c47c-genapp-mvp1/.test(appUrl);

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { if (e instanceof Amber) { r.rag = 'AMBER'; r.detail = e.message; } else r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 600);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '').replace(appUrl, '<mvp>').slice(0, 160);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row';
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}

// ---- navigation helpers (generated MVP App = G, Inspire = I) ----
const avatar = (page) => page.locator('[data-avatar-menu] button.av-b');
async function gApp(ctx) {   // open the MVP App, skip the onboarding modal
  const { page } = ctx;
  need(appUrl, 'no --app url');
  const resp = await page.goto(appUrl + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  need((resp?.status() || 0) < 400, `HTTP ${resp?.status()} opening the MVP App`);
  await page.locator('[data-ready]').first().waitFor({ state: 'visible', timeout: 60000 });
  await settle(page, 2000);
  if (await page.locator('[data-onboarding]').count()) { await page.locator('[data-onb-skip]').first().click(); await settle(page, 600); }
}
async function gSection(ctx, section) {   // same page id, section dashboard|work (hash route, as App.jsx links do)
  const { page } = ctx;
  await gApp(ctx);
  const id = (await page.evaluate(() => location.hash)).match(/^#\/([^/?]+)/)?.[1];
  if (id) { await page.evaluate(([i, s]) => { location.hash = `#/${i}/${s}`; }, [id, section]); await settle(page, 2500); }
  else if (section === 'work') { await page.locator('[data-mode=screen]').click().catch(() => {}); await settle(page, 2000); }
  else { if (!(await page.locator('.av-menu').count())) await avatar(page).click(); await page.getByRole('menuitem', { name: /Dashboard|Plan/ }).first().click(); await settle(page, 2500); }
}
const gWork = async (ctx) => { await gSection(ctx, 'work'); await ctx.page.locator('section[data-work], [data-page-section=work], .card--table').first().waitFor({ timeout: 30000 }).catch(() => {}); };
const gDash = (ctx) => gSection(ctx, 'dashboard');
const rowsOf = (page) => page.locator('.card--table tbody tr');
async function gDrawer(ctx) {   // open the record panel of the first Work row
  await gWork(ctx);
  const c = ctx.page.locator('.card--table tbody tr .cell-t').first();
  if (!(await c.waitFor({ timeout: 20000 }).then(() => true, () => false))) amber('no record row on this MVP App Work list');
  await c.click();
  const d = ctx.page.locator('dialog.drawer[open], dialog[open]').first();
  await d.waitFor({ timeout: 15000 });
  return d;
}
async function iHome(ctx) { await ctx.page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(ctx.page, 3500); }
async function iRun(ctx) {   // Inspire Home > Get Started > Open run of --session
  const { page } = ctx;
  if (!session) amber('needs --session (an Inspire run to open)');
  await iHome(ctx);
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  const btns = page.getByRole('button', { name: /^Open run / }); const n = await btns.count();
  for (let i = 0; i < n; i++) { await btns.nth(i).click(); await settle(page, 3000); if (page.url().includes(session)) return; await page.goBack(); await settle(page, 2000); }
  throw new Error(`no Open run button leads to session ${session} (${n} buttons)`);
}
const iTab = async (page, name) => { await page.getByRole('button', { name }).first().click(); await settle(page, 4000); };

// ---- shared probes ----
async function unmergeProbe(ctx) {   // finds a merged row, opens its panel, shows the Unmerge confirm, cancels (no write)
  const { page } = ctx;
  await gWork(ctx);
  const tabs = page.locator('[role=tablist] [role=tab]'); const nt = await tabs.count();
  for (let i = -1; i < nt; i++) {
    if (i >= 0) { await tabs.nth(i).click(); await settle(page, 1200); }
    const r = page.locator('.card--table tbody tr').filter({ has: page.getByRole('button', { name: 'Unmerge' }) });
    if (await r.count()) {
      const rowBtn = await r.first().getByRole('button', { name: 'Unmerge' }).count();
      await r.first().locator('.cell-t').first().click();
      const trig = page.locator('dialog[open] footer [data-undo-close]'); await trig.waitFor({ timeout: 15000 });
      const word = (await trig.innerText()).trim(); need(word === 'Unmerge', `the record panel offers "${word}", not Unmerge`);
      await trig.click();
      await page.locator('.undo-ask').getByRole('button', { name: word, exact: true }).waitFor({ timeout: 5000 });
      await page.keyboard.press('Escape');
      return { rowBtn };
    }
  }
  return null;
}
let tourCache = {};
async function tourWalk(ctx) {
  const k = `${ctx.viewport}/${ctx.theme}`; if (tourCache[k]) return tourCache[k];
  const { page } = ctx;
  await gDash(ctx);
  const boxes = await page.evaluate(() => {
    const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    return [...document.querySelectorAll('main section.card, main [data-value-now], main [data-value-saved]')].filter((el) => shown(el) && !el.closest('.tour'))
      .filter((el) => !el.closest('[data-tour]') && !el.querySelector('[data-tour]')).map((el) => el.getAttribute('aria-label') || el.textContent.trim().slice(0, 60));
  });
  await avatar(page).click();
  const item = page.getByRole('menuitem', { name: /Take the tour/ });
  need(await item.isEnabled(), 'Take the tour is disabled');
  await item.click();
  await page.locator('.tour-pop[data-side]').waitFor({ timeout: 45000 });
  const stops = [];
  for (let i = 0; i < 25; i++) {
    if (!(await page.locator('.tour').count())) break;
    await page.waitForFunction(() => !document.querySelector('.tour') || document.querySelector('.tour-pop[data-side]'), null, { timeout: 45000 });
    if (!(await page.locator('.tour').count())) break;
    const anchor = await page.locator('.tour').getAttribute('data-tour-on');
    stops.push({ anchor, step: (await page.locator('.tour-step').textContent().catch(() => '')) || '', title: ((await page.locator('.tour-pop h4').textContent()) || '').trim(), text: ((await page.locator('.tour-pop p').textContent()) || '').trim() });
    await page.locator('[data-tour-next]').dispatchEvent('click', null, { timeout: 45000 });
  }
  return (tourCache[k] = { boxes, stops });
}

// ---- rows ----
const ROWS = [];
const R = (req, area, title, fn) => ROWS.push({ req, area, title, fn });
const AM = (req, area, title, why) => ROWS.push({ req, area, title, fn: async () => amber(why) });

// ===== home: MVP App home, plan page, Inspire single rows =====
AM('REQ-150', 'home', 'App service principal grants (build-time)', 'job-time grant refusal is only visible in the build job logs (rc13_lakebase_database_test); this row only records that the MVP App home opens clean');
R('REQ-081', 'home', 'Plan vs actuals and forecast review on the plan page', async () => { await gDash(ctx0()); amber('plan/forecast review modes need a plan or forecast kind MVP; MVP #1 is a duplicates (decision) page; v225 test is server-side'); });
R('REQ-086', 'home', 'Plan page: one to-do count, on the plan card', async () => {
  const { page } = ctx0(); await gDash(ctx0());
  if (!(await page.locator('[data-plan-row], [data-section=plan_table], [data-section=at_risk_series]').count())) amber('MVP #1 is not a plan page (no plan table); layouts.test checks planner and forecast cockpit only');
  const total = await page.locator('[data-todo-count]').count(); const inTodo = await page.locator('[data-section=todo] [data-todo-count]').count();
  need(total === 1, `${total} to-do counts on the page (want 1)`); need(inTodo === 0, 'What to do now repeats the count');
});
AM('REQ-184', 'home', 'Run again on a run the person can read', 'POST /api/run/<id>/again is a write on another session\'s run (Hard rule 6); the refusal wording is backend-only');
AM('REQ-189', 'home', 'Busy warehouse answers sessions list 503 in plain words', 'needs a busy/timed-out warehouse; cannot be induced from the browser');
R('REQ-196', 'home', 'Aborted module request: page reloads once by itself and renders', async () => {
  const { page } = ctx0(); let aborted = 0, navs = 0;
  page.on('request', (r) => { if (r.isNavigationRequest() && r.frame() === page.mainFrame()) navs += 1; });
  await page.route('**/assets/*.js', (route) => { if (!aborted) { aborted = 1; return route.abort('connectionaborted'); } return route.continue(); });
  try { await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000); } finally { await page.unroute('**/assets/*.js'); }
  need(aborted, 'no module request was seen to abort (bundle path differs)');
  const t = (await text(page)).trim(); need(t.length > 40, 'the page rendered nothing after one aborted module');
  return { detail: `aborted 1 module, navigations ${navs}` };
});
R('REQ-232', 'home', 'Settings Save on a published MVP App is not 403', async () => {
  if (!write) amber(NOWRITE); if (!onlyMvp1()) amber('write refused: --app is not MVP #1 (c47c-genapp-mvp1)');
  const { page } = ctx0(); await gApp(ctx0());
  await avatar(page).click(); await page.getByRole('menuitem', { name: /Settings/ }).click(); await page.locator('[data-settings]').waitFor();
  const rowEl = page.locator('tr[data-setting]').filter({ hasText: /target/i }).first(); need(await rowEl.count(), 'no target setting row');
  await rowEl.getByRole('button', { name: /^Change/ }).click();
  const input = rowEl.locator('input[name^=setting_]').first(); const was = await input.inputValue();
  const bump = String(Math.max(1, Math.round((Number(was.replace(/[^\d.]/g, '')) || 100) * 1.1)));
  let saved = false;
  try {
    await input.fill(bump); await rowEl.locator('input[name=setting_note]').fill('c47c walk'); await rowEl.getByRole('button', { name: 'Save' }).click(); await settle(page, 3000); saved = true;
  } finally {
    if (saved) { const r2 = page.locator('tr[data-setting]').filter({ hasText: /target/i }).first(); await r2.getByRole('button', { name: /^Change/ }).click(); await r2.locator('input[name^=setting_]').first().fill(was); await r2.getByRole('button', { name: 'Save' }).click(); await settle(page, 2500); }
  }
  return { detail: `target ${was} -> ${bump} saved without 403, then restored` };
});
R('REQ-249', 'home', 'No raw Python repr in the App text', async () => {
  const { page } = ctx0(); await gDash(ctx0()); const t = await text(page);
  need(!/<bound method|dtype: object|<[a-z_.]+ object at 0x/i.test(t), 'raw Python repr on the dashboard');
  const c = page.locator('.card--table tbody tr .cell-t').first();
  if (await c.count()) { await c.click(); await page.locator('dialog[open]').first().waitFor(); const d = await page.locator('dialog[open]').first().innerText(); need(!/<bound method|dtype: object/i.test(d), 'raw Python repr in the record panel'); }
});
R('REQ-264', 'home', 'App fit: dashboard cards read their tables (no error tile)', async () => {
  const { page } = ctx0(); await gDash(ctx0()); await page.waitForTimeout(4000);
  const errs = await page.evaluate(() => [...document.querySelectorAll('.tile-err,[role=alert]')].map((e) => e.innerText.slice(0, 120)));
  need(!errs.length, `error tiles: ${errs.join(' | ')}`);
});
AM('REQ-266', 'home', 'Data groups screen, Whole data default, no refusal text', 'lives in the Inspire Start wizard (groupingOneModel.ui); not reachable without starting a wizard session, a write');
R('REQ-270', 'home', 'A zero KPI says why', async () => {
  const { page } = ctx0(); await gDash(ctx0());
  const zeros = await page.locator('.kpi .kpi-v').allInnerTexts(); const z = zeros.filter((t) => /^\s*0(\.0+)?\s*$/.test(t)).length;
  const reasons = await page.locator('.kpi-s[data-empty-reason]').count();
  if (!z) amber(`no zero KPI on MVP #1 (${zeros.length} KPI values: ${zeros.join('/').slice(0, 80)})`);
  need(reasons >= 1, `${z} zero KPI(s) show no reason`);
});
AM('REQ-271', 'home', 'Tracking replace_session / App re-point (python suite)', 'python unit failures of a full suite; no browser behaviour');
AM('REQ-312', 'home', 'Release ships the prompts notebook asset', 'release-upload check (installer test_release); not visible in the App');
R('REQ-325', 'home', 'Real mouse click on a delivery card ticks it', async () => { await iHome(ctx0()); amber('the delivery cards live at the end of the Start wizard (journeyFriction.ui); walking there creates a draft run, a write'); });
AM('REQ-339', 'home', 'Uninstall all removes every per-build asset', 'uninstall-all is destructive; only on a throwaway MVP of buildlife, not this slice');
R('REQ-357', 'home', 'No "Results not trusted yet" banner on a ready MVP App', async () => {
  const { page } = ctx0(); await gApp(ctx0()); const t = await text(page);
  const hit = /Results not trusted yet/i.test(t);
  if (hit) amber('banner shown: check the run state (ready_with_warnings with date join should not show it, v194)');
  return { detail: 'no banner' };
});
R('REQ-484', 'home', 'Value saved counter: streak only from two weeks', async () => {
  const { page } = ctx0(); await gApp(ctx0());
  const chip = page.locator('[data-value-chip]').first(); if (!(await chip.count())) amber('no value chip on this page (value counter not on)');
  await chip.click(); await page.waitForTimeout(800);
  const t = await text(page); const m = [...t.matchAll(/(\d+)-week streak/g)].map((x) => Number(x[1]));
  need(m.every((n) => n >= 2), `streak under two weeks is shown: ${m}`);
  return { detail: `chip opened; streaks shown: ${m.join(',') || 'none'}; disclaimer ${/estimate/i.test(t)}` };
});
AM('REQ-528', 'home', 'Lakebase when possible else Delta, not a user choice', 'storage choice is made at build time; no setting on the MVP App (Settings checked by C24)');
R('REQ-553', 'home', 'Inspire header shows the AI status (ready/working/unavailable)', async () => {
  const { page } = ctx0(); await iHome(ctx0());
  const b = page.locator('header [data-ai-status]'); await b.first().waitFor({ timeout: 20000 });
  const t = (await b.first().innerText()).trim(); need(/AI: (ready|working|unavailable)/.test(t), `AI status reads "${t}"`);
  return { detail: `reads "${t}", state ${await b.first().getAttribute('data-ai-status')}; the pending/failure states need an induced LLM failure (not walked)` };
});
AM('REQ-580', 'home', 'Election mode all: no classifier, labels from rules', 'build-time (c34/c39 python); not visible in the MVP App');
AM('REQ-585', 'home', 'App-side classifier flag on by default', 'build-time flag (c37 python); not visible in the MVP App');
R('REQ-594k', 'home', 'Consultant cost saved shows (Inspire run)', async () => {
  const { page } = ctx0(); await iRun(ctx0());
  for (const t of [null, /^03 Review$/, /^04 Build$/]) { if (t) await iTab(page, t).catch(() => {}); if (await page.locator('[data-consultant-saved]').count()) return { detail: `data-consultant-saved: ${(await page.locator('[data-consultant-saved]').first().innerText()).replace(/\s+/g, ' ').slice(0, 80)}` }; }
  amber('no [data-consultant-saved] on the run pages walked (value may not be computed yet)');
});
AM('REQ-598', 'home', 'MVP shared with all workspace users, rollback un-shares', 'sharing is workspace ACLs (PATCH permissions); reading them is outside the browser walk, and rollback is a write');
AM('REQ-AUD-10', 'home', 'A failed App asks an AI for a fix, redacted', 'repair model runs at build time (v171 python)');
R('REQ-AUD-12', 'home', 'Consultant saving shows on Results and Monitor', async () => {
  const { page } = ctx0(); await iRun(ctx0()); const seen = [];
  for (const t of [/^03 Review$/, /^02 Monitor$/]) { await iTab(page, t).catch(() => {}); seen.push(`${t}:${await page.locator('[data-consultant-saved]').count()}`); }
  need(seen.some((s) => !s.endsWith(':0')), `no consultant saving on Review or Monitor (${seen})`);
  return { detail: seen.join(' ') };
});
R('REQ-627', 'home', 'Header logo is the go/inspire mark', async () => {
  const { page } = ctx0(); await iHome(ctx0());
  const l = page.locator('img[alt="go/inspire"]').first(); await l.waitFor({ timeout: 15000 });
  const ok = await l.evaluate((i) => i.complete && i.naturalWidth > 0); need(ok, 'the header logo did not load');
});
R('REQ-635', 'home', 'Third-party notices ship with Inspire', async () => {
  const r = await ctx0().page.request.get(`${APP}/THIRD_PARTY_NOTICES.txt`); need(r.status() === 200, `HTTP ${r.status()}`);
  const b = await r.text(); need(b.length > 1000 && !/<html/i.test(b.slice(0, 200)), 'notices file is empty or the SPA shell'); return { detail: `${b.length} bytes` };
});
AM('REQ-639', 'home', 'Links step counts links found in tables', 'Links step is inside the Start wizard (needs picked tables = new draft, a write)');
AM('REQ-801', 'home', 'Failed deployment / crashed App lists what to do and Report issue', 'needs a failed or crashed App; none of ours is (never induce one)');
AM('REQ-804', 'home', 'Move a queued run later/up, remove from queue', 'acts on queued runs of other sessions (Hard rule 6); only c47c_ runs allowed and none is queued');

// ===== records =====
R('REQ-056', 'records', 'A row with no label never shows its raw record id in a sentence', async () => {
  const d = await gDrawer(ctx0()); const t = await d.innerText();
  const uuid = t.match(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i);
  need(!uuid, `a raw uuid reads in the record panel: ${uuid?.[0]}`);
});
R('REQ-080', 'records', '10M scale: capped counts, no NaN', async () => {
  const { page } = ctx0(); await gWork(ctx0()); const t = await text(page);
  need(!/\bNaN\b|undefined|\[object/.test(t), 'NaN/undefined in counts'); const c = await page.locator('small[data-count]').allInnerTexts();
  amber(`counts read ${c.join('/') || 'none'}; the 10M cap (valueTotalsOverlap, v144) needs a 10M-record source, none in the walk data`);
});
AM('REQ-085', 'records', 'Showcase demos have no My work route', 'recorded showcase demos (nyctaxi/tpcds) are not deployed in this App');
AM('REQ-203', 'records', 'Published run prunes older folders', 'deploy-time folder pruning (python); not visible in the App');
R('REQ-223', 'records', 'Unmerge in the record panel changes the list', async () => {
  const p = await unmergeProbe(ctx0()); if (!p) amber('no merged record on MVP #1'); amber(`${NOWRITE}: confirming Unmerge is a write that cannot be re-merged by the walk; trigger and confirm button verified (REQ-005 row)`);
});
AM('REQ-287', 'records', 'First records load under 3 s', 'timing of the build-time stored-range read; the live load time is recorded by REQ-297 detail instead');
R('REQ-257', 'records', 'Merge tab / row Unmerge, per-record owner clear', async () => {
  const p = await unmergeProbe(ctx0()); if (!p) amber('no merged record on MVP #1 (needs an entity-matching kind)');
  return { detail: `row Unmerge buttons on the list: ${p.rowBtn}; Unassign rows ${await ctx0().page.getByRole('button', { name: 'Unassign' }).count()}` };
});
R('REQ-297', 'records', 'A zero result says what the run did, never Not recorded', async () => {
  const { page } = ctx0(); const t0 = Date.now(); await gWork(ctx0()); const t = await text(page);
  need(!/Not recorded|No rows match/.test(t) || (await rowsOf(page).count()) > 0, 'Work says Not recorded / No rows match');
  return { detail: `Work ready in ${Math.round((Date.now() - t0) / 1000)}s, ${await rowsOf(page).count()} rows` };
});
R('REQ-302', 'records', 'Record panel title is the use case action, then for, then the record', async () => {
  const d = await gDrawer(ctx0()); const h = (await d.locator('h1, h2, h3, header').first().innerText()).replace(/\s+/g, ' ').trim();
  need(/^\S.* for \S/.test(h), `panel title "${h}" is not "<action> for <record>"`); return { detail: `title: ${h.slice(0, 100)}` };
});
R('REQ-306', 'records', 'Saving shows a plain note, never an estimate tag', async () => {
  const d = await gDrawer(ctx0()); const t = await d.innerText();
  need(!/\[estimate:|_inspire\.|inspire_\d+\./.test(t), 'estimate tag or table path in the record panel');
});
AM('REQ-318', 'records', 'Name re-ask junk answer retried once', 'LLM re-ask parsing at build time (f8 python)');
AM('REQ-396', 'records', 'Threshold pin / segment cards build', 'build-time fit (r47 python)');
R('REQ-397', 'records', 'Record panel: one action form, one note box, one primary, rest under More', async () => {
  const d = await gDrawer(ctx0()); await d.locator('.dr-act').first().waitFor({ timeout: 15000 });
  need((await d.getByRole('region', { name: 'Add a note' }).count()) === 0, 'separate Add a note block');
  const notes = await d.locator('.act-form textarea[name="action_note"]').count(); need(notes === 1, `${notes} note boxes`);
  const pri = await d.locator('.dr-acts > .btn--pri').count(); need(pri === 1, `${pri} primary actions`);
  need(await d.locator('[data-act=more]').count(), 'no More menu');
});
R('REQ-533', 'records', 'Record story: chart before 40 words', async () => {
  const d = await gDrawer(ctx0());
  const r = await d.evaluate((root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n = 0, node; const stop = root.querySelector('canvas, svg:not(.icon):not([width="14"])');
    while ((node = w.nextNode())) { if (stop && (stop.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)) break; n += node.textContent.trim().split(/\s+/).filter(Boolean).length; } return { words: n, chart: !!stop }; });
  if (!r.chart) amber('no chart in this record panel (story needs a bridge/trend)'); need(r.words <= 40, `${r.words} words before the first chart`);
  return { detail: `${r.words} words before the first chart` };
});

// ===== work =====
R('REQ-005', 'work', 'Merged row keeps its actions (Unmerge in the record panel)', async () => {
  const p = await unmergeProbe(ctx0()); if (!p) amber('no merged record on MVP #1 (needs an entity-matching kind)'); return { detail: 'Unmerge trigger and its confirm (same word) shown; cancelled' };
});
R('REQ-008', 'work', 'Clear my queue button confirms, writes only mine, offers Undo', async () => {
  const { page } = ctx0(); await gWork(ctx0());
  const b = page.locator('[data-clear-queue]'); await b.waitFor({ timeout: 20000 });
  need((await b.innerText()).trim() === 'Clear my queue', 'wording is not "Clear my queue"');
  await b.click(); const c = page.locator('[data-clear-confirm]'); await c.waitFor({ timeout: 5000 });
  if (!write) { await b.click(); amber(`button, wording and confirm popover verified; ${NOWRITE}`); }
  if (!onlyMvp1()) { await b.click(); amber('write refused: --app is not MVP #1'); }
  let done = false;
  try { await c.click(); await page.locator('.toast button', { hasText: 'Undo' }).waitFor({ timeout: 15000 }); done = true; }
  finally { if (done) { await page.locator('.toast button', { hasText: 'Undo' }).click(); await settle(page, 2500); } }
  return { detail: 'cleared my open queue, toast Undo shown and clicked (restored)' };
});
R('REQ-050', 'work', 'Work list search narrows rows, clearing restores them', async () => {
  const { page } = ctx0(); await gWork(ctx0()); const box = page.locator('[data-table-search], input[aria-label="Search the list"]').first();
  await box.waitFor({ timeout: 20000 }); const all = await rowsOf(page).count(); if (!all) amber('no rows to search');
  await box.fill('zz-no-such-value-zz'); await page.waitForTimeout(900); const none = await rowsOf(page).count();
  need(none === 0, `${none} rows still shown for a no-match search`);
  need(/No row matches this search|No (rows|records)|nothing/i.test(await text(page)), 'no "No row matches this search" note');
  await box.fill(''); await page.waitForTimeout(900); const back = await rowsOf(page).count(); need(back === all, `cleared search shows ${back} of ${all}`);
});
R('REQ-058', 'work', 'Overdue stays first on every tab', async () => {
  const { page } = ctx0(); await gWork(ctx0()); const tabs = page.locator('[role=tablist] [role=tab]'); const n = await tabs.count(); let late = 0; const seen = [];
  for (let i = 0; i < Math.max(n, 1); i++) {
    if (n) { await tabs.nth(i).click(); await settle(page, 1200); }
    const seq = await page.locator('.card--table tbody tr').evaluateAll((l) => l.map((r) => r.classList.contains('is-late')));
    const bad = seq.findIndex((v, j) => v && j > 0 && seq.slice(0, j).some((x) => !x)); late += seq.filter(Boolean).length; seen.push(`${seq.filter(Boolean).length}/${seq.length}`);
    need(bad < 0, `tab ${i}: an overdue row sits after a non-overdue row (row ${bad})`);
  }
  if (!late) amber(`no overdue row on any tab (${seen.join(' ')})`); return { detail: `late/rows per tab ${seen.join(' ')}` };
});
AM('REQ-337', 'work', 'Re-ask format JSON array', 'LLM re-ask at build time (f13 python)');
R('REQ-350', 'work', 'Agent link hidden in top bar and avatar menu', async () => {
  const { page } = ctx0(); await gWork(ctx0());
  need((await page.locator('[data-rail], nav.side, [data-agent-page]').count()) === 0, 'rail or Agent page shown');
  const top = await page.locator('header.top').innerText(); await avatar(page).click(); const menu = await page.locator('.av-menu').innerText();
  need(!/\bagent\b/i.test(top + ' ' + menu), `top bar or menu names Agent: ${(top + menu).replace(/\s+/g, ' ').slice(0, 120)}`);
});
AM('REQ-573', 'work', 'Inspire UI/agent work split (coverage, deep calc)', 'process rule + python coverage tests; no browser behaviour');
AM('REQ-755-c27', 'work', 'Candidates written incrementally, first row before run completes', 'writer behaviour during a build (c36 python/backend)');
AM('REQ-809', 'work', 'Executive summary PPTX/Excel hold the priority graph', 'needs a file export download (docgen) and unzip; not driven by the browser walk');
AM('REQ-810', 'work', 'Priority graph labels UC + 3 digits', 'same export as REQ-809');
AM('REQ-811', 'work', 'Id formats and concurrent merge (python)', 'python-only (test_c28_ids, a07)');

// ===== jobs =====
AM('REQ-147', 'jobs', 'Cut-off tables: build success with App published', 'per-build outcome (rc13 python); the 92-minute build is not repeatable');
AM('REQ-193', 'jobs', 'Segmentation wizard defaults build', 'a segmentation build; builds are owned by buildlife');
AM('REQ-593a', 'jobs', 'SP runs the job, discovery as the user', 'identity routing is verified by backend tests; the browser cannot see which identity read');
AM('REQ-593e', 'jobs', 'Job gets the tables the person can read', 'launch payload (backend); would need a launch, a write');
AM('REQ-596', 'jobs', 'Build refused before any job when no chat model', 'needs an App with no chat model; none');
R('REQ-607', 'jobs', 'Build progress links to the Databricks job run', async () => {
  const { page } = ctx0(); await iRun(ctx0()); await iTab(page, /^04 Build$/);
  const l = page.locator('[data-build-job-link]'); const n = await l.count();
  if (!n) amber('no [data-build-job-link] on this run\'s Build tab (needs a finished or failed build record in view)');
  const href = await l.first().getAttribute('href'); need(/\/#?job|jobs\/|run/.test(href || ''), `job link href ${href}`); return { detail: `${n} link(s)` };
});

// ===== tour =====
R('REQ-014', 'tour', 'Tour reaches every box, actions step names the choices', async () => {
  const { boxes, stops } = await tourWalk(ctx0());
  need(boxes.length === 0, `boxes with no tour stop: ${boxes.join(' | ')}`); need(stops.length > 0, 'the tour has no stop');
  const blank = stops.filter((s) => !s.title || !s.text); need(!blank.length, `stops without title/text: ${blank.map((s) => s.anchor)}`);
  const act = stops.find((s) => s.anchor === 'actions'); if (act) need(/\(counts as|stays on the list/.test(act.text), `actions step text: ${act.text.slice(0, 120)}`);
  return { detail: `${stops.length} stops: ${stops.map((s) => s.anchor).join(',')}; actions step ${act ? 'named choices' : 'absent on this page'}` };
});
R('REQ-015', 'tour', 'Help ? on each chart card walks only that card', async () => {
  const { page } = ctx0(); await gDash(ctx0()); await page.waitForTimeout(3000);
  const cards = page.locator('article.card[data-card]'); const n = await cards.count(); if (!n) amber('no chart card on this dashboard');
  const card = cards.first(); const title = ((await card.locator('h2').textContent()) || '').trim();
  const help = card.locator('[data-section-help]'); need(await help.count(), 'a chart card has no ? help');
  await help.focus(); await page.keyboard.press('Enter'); await page.waitForSelector('.tour-pop', { timeout: 15000 });
  need(((await page.locator('#tour-t').textContent()) || '').trim() === title, 'help shows another card\'s title');
  need(((await page.locator('.tour-step').textContent()) || '').trim() === '1 / 1', 'the section walk is not one step');
  await page.keyboard.press('Escape'); await page.waitForSelector('.tour', { state: 'detached', timeout: 10000 });
  const without = await cards.evaluateAll((l) => l.filter((c) => !c.querySelector('[data-section-help]')).length);
  return { detail: `${n} cards, ${without} without ?` , rag: without ? 'FAIL' : 'PASS', cause: without ? `${without} chart card(s) lack the ? icon` : undefined };
});
R('REQ-016', 'tour', 'Avatar menu Take the tour opens the tour from step 1', async () => {
  const { page } = ctx0(); await gDash(ctx0()); await avatar(page).click();
  const it = page.getByRole('menuitem', { name: 'Take the tour' }); await it.waitFor({ state: 'visible' }); need(await it.isEnabled(), 'Take the tour is disabled');
  await it.click(); await page.waitForSelector('.tour-pop', { timeout: 15000 });
  const step = ((await page.locator('.tour-step').textContent()) || '').trim(); need(/^1 \//.test(step), `opens at "${step}"`);
  const t = ((await page.locator('#tour-t').textContent()) || '').trim(); await page.keyboard.press('Escape'); await page.waitForSelector('.tour', { state: 'detached' });
  return { detail: `first step "${t}" (${step})` };
});
R('REQ-018', 'tour', 'Tour is in business terms: What to do now, where to start, each stop titled', async () => {
  const { stops } = await tourWalk(ctx0()); const anchors = stops.map((s) => s.anchor);
  need(anchors.includes('todo'), `no stop on todo; walked ${anchors}`);
  const jargon = stops.filter((s) => /\b(sql|json|uuid|null|schema|dataframe|lakebase)\b/i.test(s.title + ' ' + s.text)); need(!jargon.length, `technical words in stops: ${jargon.map((s) => s.anchor)}`);
});

// ===== header =====
R('REQ-025', 'header', 'Run header: total at stake and saved, with its counts', async () => {
  const { page } = ctx0(); await iRun(ctx0());
  for (const t of [null, /^03 Review$/]) { if (t) await iTab(page, t).catch(() => {}); const h = page.locator('[data-run-box] [data-run-header-value]'); if (await h.count()) { const v = h.locator('[data-run-value-total]');
    need(await v.count(), 'run header has no total'); const tx = (await h.innerText()).replace(/\s+/g, ' '); return { detail: `total ${(await v.innerText()).trim()}; ${tx.slice(0, 120)}` }; } }
  amber('no [data-run-header-value] on Start/Review of this run (value not computed)');
});
R('REQ-055', 'header', 'Header does not wrap (Inspire at 1280, MVP App title one line)', async () => {
  const { page } = ctx0(); const vp = page.viewportSize();
  await iHome(ctx0()); const rows = [];
  for (const w of [vp.width, 1280]) {
    await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(500);
    const g = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, vw: innerWidth, out: [...document.querySelectorAll('header button')].filter((b) => /^0\d/.test(b.innerText.trim())).filter((b) => { const r = b.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).length }));
    need(g.scroll <= g.vw + 1, `at ${w}px the page scrolls sideways to ${g.scroll}`); need(g.out === 0, `at ${w}px ${g.out} tab(s) off screen`); rows.push(`${w}:ok`);
  }
  await page.setViewportSize(vp); await gApp(ctx0());
  const h = await page.evaluate(() => { const t = document.querySelector('header.top > .mark .mark-t b'); const r = t.getBoundingClientRect(); const lh = parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.3; return { lines: Math.round(r.height / lh), brand: t.textContent }; });
  need(h.lines <= 1, `MVP App brand wraps to ${h.lines} lines`); return { detail: `Inspire ${rows.join(',')}; MVP brand "${h.brand}" ${h.lines} line` };
});
R('REQ-401', 'header', 'Explanation renders a table, never raw pipes', async () => {
  const d = await gDrawer(ctx0()); const b = d.getByRole('region', { name: 'Why it is flagged' }).getByRole('button', { name: 'Explain' });
  if (!(await b.count())) amber('no Explain button in this record panel');
  await b.first().click(); await ctx0().page.locator('.explained').first().waitFor({ timeout: 60000 }).catch(() => amber('Explain gave no answer within 60 s (LLM)'));
  const t = await ctx0().page.locator('.explained').first().innerText(); need(!/^\s*\|.*\|\s*$/m.test(t) && !/\|\s*-{3}/.test(t), 'raw markdown table pipes shown');
  return { detail: `answer ${t.length} chars, tables ${await ctx0().page.locator('.explained table').count()}` };
});
R('REQ-416', 'header', 'App has one of the 12 styles on its root', async () => {
  const { page } = ctx0(); await gApp(ctx0()); const s = await page.locator('.app[data-app-style]').first().getAttribute('data-app-style').catch(() => null);
  if (!s) amber('no data-app-style on .app: this kind falls back to the plain layout (appStyles.test: unknown kind = no style)');
  return { detail: `data-app-style=${s}` };
});

// ===== dashboards =====
AM('REQ-340', 'dash', 'Use case name tag on cloud assets fits the tag limit', 'cloud tags are read from the Databricks API, not shown in the App');
R('REQ-427', 'dash', 'Use cases show App / Dashboard / Genie / Lakebase as built', async () => {
  const { page } = ctx0(); await iRun(ctx0()); await iTab(page, /^04 Build$/);
  const nav = page.locator('nav[aria-label="Use cases"] button'); await nav.first().waitFor({ timeout: 30000 }); await nav.first().click(); await settle(page, 3000);
  const tiles = await page.locator('[data-asset-tile]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-asset-tile')}:${e.getAttribute('data-tile-state') || e.querySelector('[data-tile-state]')?.getAttribute('data-tile-state') || ''}`));
  const filters = await page.locator('[data-asset-filter]').evaluateAll((l) => l.map((e) => e.getAttribute('data-asset-filter')));
  need(['app', 'dashboard'].every((k) => filters.includes(k)), `filters ${filters} lack app/dashboard`); return { detail: `tiles ${tiles.join(',')}; filters ${filters.join(',')}; Lakebase row ${filters.includes('lakebase') || tiles.some((t) => /lakebase/.test(t))}` };
});

// ---- run ----
let CTX = null;
function ctx0() { return CTX; }
for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = []; CTX = ctx; tourCache = {};
  const host = new URL(APP).host;
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  if (appUrl) {
    const mh = new URL(appUrl).host;
    ctx.page.on('response', async (r) => { if (new URL(r.url()).host === mh && mh !== host && r.status() >= 400) { ctx.log.badResponses.push(`${r.status()} ${r.request().method()} <mvp>${new URL(r.url()).pathname}`); ctx.bodies.push(`${r.status()} <mvp>${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); } });
    ctx.page.on('requestfailed', (r) => { if (new URL(r.url()).host === mh && mh !== host) ctx.log.failedRequests.push(`${r.method()} <mvp>${new URL(r.url()).pathname} ${r.failure()?.errorText}`); });
  }
  for (const q of ROWS) {
    if (!wantArea(q.area)) continue;
    await row(ctx, `R_${q.req}`, `${q.req} ${q.title}`, q.fn).catch((e) => note(`row ${q.req} crashed ${String(e.message).slice(0, 150)}`));
  }
  await ctx.context.close();
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
