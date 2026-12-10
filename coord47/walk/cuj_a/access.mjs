// g3_access walk: A11..A16 (catalog access check, Request Access). --cuj explore|A11..A16. Never launches a run, never sends a request that could notify a human.
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const cuj = a.cuj || 'explore';
const res = results(out, { walk: `access-${cuj}`, cuj });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const CELLS = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t]));
const WALK = 'inspire_kinds_rc7.c47_walk';
const AMBER_CAT = 'adb_fe_uae_01'; // person reads, App cannot (explore: its schemas are state app)
const RED_TABLES = ['amrali_semunity', 'amrali_semunity.inspire_t1_retail_bank']; // accessible schema holding tables the person cannot read (state person)

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n').slice(0, 8).join(' / ').slice(0, 700); }
  await settle(page, opts.settle ?? 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  if (r.expected4xx) { // the designed refusal this row asserts (run check 403 naming the unreadable tables): kept in the row, not counted as a console/4xx failure
    r.expectedResponses = r.badResponses.filter((x) => /\/api\/run\/check/.test(x)); r.badResponses = r.badResponses.filter((x) => !/\/api\/run\/check/.test(x));
    if (r.expectedResponses.length) r.consoleErrors = r.consoleErrors.filter((x) => !/Failed to load resource.* 403/.test(x)).concat(r.consoleErrors.filter((x) => /Failed to load resource.* 403/.test(x)).slice(r.expectedResponses.length));
  }
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || ''} ${r.detail || ''}`.slice(0, 300));
  return r;
}
const blocked = (why) => ({ rag: 'NOT-RUN', blocked: true, detail: `BLOCKED: ${why}` });
const notRun = (why) => ({ rag: 'NOT-RUN', detail: why });

async function cellLoop(fn) {
  const browser = await launch();
  for (const [viewport, theme] of CELLS) {
    const ctx = await openContext(browser, { viewport, theme });
    ctx.first = viewport === 'desktop' && theme === 'light';
    ctx.bodies = [];
    ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
    // window.open is stubbed so the Databricks Permissions page is never opened; the URL it was asked for is kept.
    await ctx.context.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; });
    try { await fn(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
    await ctx.context.close();
  }
  res.save(); await browser.close();
  process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
}

const next = async (page) => { await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2000); };
async function toGrid(ctx) {
  const { page } = ctx;
  await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill('c47a_access walk');
  await next(page); await page.locator('[data-wiz-path=discover]').click(); await next(page);
  await page.locator('[data-wiz-kind=choose]').click();
  await visible(page.locator('[data-catalog-grid]'), 240000);
  await page.waitForTimeout(10000); // unknown catalogs settle after 8 s (REQ-803)
}
const grid = (page, name) => page.locator(`[data-grid-row="${name}"]`);
async function expand(page, name) {
  const b = page.getByRole('button', { name: `Expand ${name}`, exact: true });
  if (await b.count()) await b.click();
  await page.waitForFunction(() => !/Loading/.test(document.querySelector('[data-catalog-grid]')?.innerText || ''), null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1000);
}
async function showLocked(page) {
  const t = page.locator('[data-grid-locked-toggle]');
  if ((await t.count()) && (await t.getAttribute('aria-expanded')) !== 'true') { await t.click(); await page.waitForTimeout(800); }
}
const states = (page) => page.evaluate(() => {
  const out = { ok: 0, person: 0, app: 0, unknown: 0, personWithBox: 0, okWithBox: 0, personNoRequest: [], unknownRows: [] };
  for (const r of document.querySelectorAll('[data-grid-row]')) {
    const st = r.getAttribute('data-grid-state'); const n = r.getAttribute('data-grid-row'); out[st] = (out[st] || 0) + 1;
    const box = !!r.querySelector('input[type=checkbox]');
    if (st === 'person' && box) out.personWithBox++;
    if (st === 'ok' && box) out.okWithBox++;
    if (st === 'person' && !r.querySelector('button[aria-label="Request Access"]')) out.personNoRequest.push(n);
    if (st === 'unknown' || /Could not check access/.test(r.innerText)) out.unknownRows.push(n);
  }
  return out;
});
const me = async (ctx) => (await ctx.context.request.get(APP + '/api/me')).json();
// Read-only: asks what a Request Access of this securable would do (POST /api/access-request/check sends nothing).
async function destinationsOf(ctx, type, fullName, who) {
  const q = '`' + fullName.split('.').join('`.`') + '`';
  const privilege = type === 'TABLE' ? 'SELECT' : 'USE ' + type;
  const r = await ctx.context.request.post(APP + '/api/access-request/check', { data: { statements: [`GRANT ${privilege} ON ${type} ${q} TO \`${who}\``] } });
  const j = await r.json().catch(() => ({}));
  return { status: r.status(), offered: j.offered === true, destinations: j.destinations || [], reason: j.reason || j.error || '' };
}

// ---- A12: states of the grid ----
async function a12(ctx) {
  const { page } = ctx; let st; let ident;
  await row(ctx, 'A12_REQ-825', 'Grid shows green (both read), red (person cannot), amber (only App cannot); red rows have no tick box', async () => {
    await toGrid(ctx); await expand(page, AMBER_CAT); await expand(page, RED_TABLES[0]); await expand(page, RED_TABLES[1]); await showLocked(page);
    st = await states(page); ident = await me(ctx);
    const bad = [];
    if (!st.ok) bad.push('no green rows'); if (!st.person) bad.push('no red rows'); if (!st.app) bad.push('no amber row under ' + AMBER_CAT);
    if (st.personWithBox) bad.push(`${st.personWithBox} red rows have a tick box`);
    return { detail: JSON.stringify({ ok: st.ok, person: st.person, app: st.app, unknown: st.unknown }), rag: bad.length ? 'FAIL' : 'PASS', error: bad.join('; ') || undefined };
  });
  await row(ctx, 'A12_REQ-826', 'Red rows say No access with a Request button; locked toggle and note are shown', async () => {
    const t = (await text(page));
    const bad = [];
    if (!/Show \d+ catalogs? you cannot read/.test(t) && !(await page.locator('[data-grid-locked-toggle]').count())) bad.push('no locked toggle');
    if (!(await page.locator('[data-grid-locked-note]').count())) bad.push('no locked note');
    if (st.personNoRequest.length) bad.push('red rows without Request Access: ' + st.personNoRequest.slice(0, 3));
    if (!/No access/.test(t)) bad.push('no "No access" text');
    return { detail: `red=${st.person}`, rag: bad.length ? 'FAIL' : 'PASS', error: bad.join('; ') || undefined };
  });
  await row(ctx, 'A12_REQ-313', 'A red row says what is missing and who gives it (status title)', async () => {
    const title = await page.locator('[data-grid-row][data-grid-state=person] [data-grid-status]').first().getAttribute('title');
    return { detail: title, rag: /Missing/.test(title || '') ? 'PASS' : 'FAIL', error: /Missing/.test(title || '') ? undefined : `title=${title}` };
  });
  await row(ctx, 'A12_REQ-AUD-04', 'Permissions scanned at load: no row stays on Checking access', async () => {
    const spin = await page.locator('[data-grid-row]', { hasText: 'Checking access' }).count();
    const names = st.unknownRows;
    return { detail: `checking=${spin}; could-not-check=${names.join(',')}`, rag: spin ? 'FAIL' : names.length ? 'AMBER' : 'PASS',
      reason: names.length ? 'REQ-803 fallback: catalogs whose App probe did not answer settle to "Could not check access" with a Try again (not a stuck spinner)' : undefined, error: spin ? 'rows still Checking access after 10 s + settle' : undefined };
  });
  await row(ctx, 'A12_REQ-AUD-05', 'Request Access offered in the grid itself (no leaving the App)', async () => {
    const n = await page.locator('[data-grid-row][data-grid-state=person] button[aria-label="Request Access"]').count();
    const g = await page.locator('button[aria-label="Let go/inspire read"]').count();
    return { detail: `Request Access buttons=${n}; Let go/inspire read=${g}`, rag: n && g ? 'PASS' : 'FAIL', error: n && g ? undefined : 'missing a Request Access / Let go/inspire read button' };
  });
  await row(ctx, 'A12_REQ-593e', 'Person and App are different identities and the grid tells their gaps apart (red vs amber)', async () => {
    const same = ident.person?.username === ident.app?.username;
    return { detail: `person=${ident.person?.displayName} app=${ident.app?.displayName} red=${st.person} amber=${st.app}`, rag: !same && st.person && st.app ? 'PASS' : 'FAIL', error: !same && st.person && st.app ? undefined : 'identities equal or a state missing' };
  });
}

// ---- A13 / A14 / A15: Request Access (nothing is sent that could notify a human) ----
async function a13_15(ctx, which) {
  const { page } = ctx;
  let target = ''; let who = ''; let probe = null; let tableProbe = null; let clicked = false; let reqBody = null;
  await row(ctx, `${which}_REQ-795`, 'What a Request Access does (API + destination), read-only', async () => {
    await toGrid(ctx); await showLocked(page); who = (await me(ctx)).person?.username;
    const reds = await page.evaluate(() => [...document.querySelectorAll('[data-grid-row][data-grid-state=person]')].map((r) => r.getAttribute('data-grid-row')).filter((n) => !n.includes('.')));
    for (const c of reds) { const p = await destinationsOf(ctx, 'CATALOG', c, who); note(`probe ${c} offered=${p.offered} dest=${p.destinations.join('|')} reason=${p.reason.slice(0, 80)}`); probe = { c, ...p }; if (!p.offered) { target = c; break; } }
    await expand(page, RED_TABLES[0]); await expand(page, RED_TABLES[1]);
    const redTable = await page.evaluate(() => [...document.querySelectorAll('[data-grid-row][data-grid-state=person]')].map((r) => r.getAttribute('data-grid-row')).find((n) => n.split('.').length === 3) || '');
    if (redTable) tableProbe = { t: redTable, ...(await destinationsOf(ctx, 'TABLE', redTable, who)) };
    const d = `catalog probes: last ${probe?.c} offered=${probe?.offered} dest=[${(probe?.destinations || []).join(', ')}]; table ${tableProbe?.t} offered=${tableProbe?.offered} dest=[${(tableProbe?.destinations || []).join(', ')}] reason=${tableProbe?.reason}`;
    if (!ctx.first) return { detail: d };
    return { detail: `POST /api/access-request -> Databricks RFA POST /api/3.0/rfa/requests as the App with behalf_of the person; notifies the destination of the securable (its owner, else schema, else catalog owner). ${d}. Send leg ${target ? 'would send nothing (no destination)' : 'BLOCKED: would notify the destination above; rule 7'}` };
  });
  if (!ctx.first) {
    if (which === 'A15') return;
    await row(ctx, `${which}_REQ-799`, 'Red rows show the Request button (read-only revisit)', async () => {
      const n = await page.locator('button[aria-label="Request Access"]').count();
      return { detail: `buttons=${n}`, rag: n ? 'PASS' : 'FAIL', error: n ? undefined : 'no Request Access button' };
    });
    return;
  }
  await row(ctx, which === 'A13' ? 'A13_REQ-796' : 'A15_REQ-131', `Press Request Access on ${target || '(none safe)'}: row shows an answer and Try again`, async () => {
    if (!target) return blocked(`every red catalog has a destination (${probe?.destinations?.join(', ')}); pressing Request would notify them; rule 7`);
    const r = grid(page, target);
    const resp = page.waitForResponse((x) => x.url().includes('/api/access-request') && x.request().method() === 'POST', { timeout: 60000 });
    await r.locator('button[aria-label="Request Access"]').click(); clicked = true;
    const got = await resp; reqBody = await got.json().catch(() => ({}));
    if (which === 'A15') await page.locator('[role=dialog]:not([data-start-wizard])').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2000);
    if (reqBody?.sent || (reqBody?.results || []).some((x) => x.sent)) throw new Error('UNEXPECTED: the request was sent');
    const tryBtn = which === 'A15' ? 1 : await r.getByRole('button', { name: 'Try again' }).count();
    return { detail: `answer sent=${reqBody.sent} reason=${(reqBody.results?.[0]?.reason || reqBody.reason || '').slice(0, 120)}; row text: ${(await r.innerText()).replace(/\s+/g, ' ').slice(0, 160)}`, rag: tryBtn ? 'PASS' : 'FAIL', error: tryBtn ? undefined : 'no Try again on the row after Request' };
  });
  if (which === 'A13') await row(ctx, 'A13_REQ-799', 'Try again on the row re-reads only and says Still no access', async () => {
    if (!clicked) return blocked('no Request was pressed (rule 7), so there is no Try again to press');
    const r = grid(page, target);
    const resp = page.waitForResponse((x) => x.url().includes('/api/access-request/check'), { timeout: 60000 });
    await page.keyboard.press('Escape'); await r.getByRole('button', { name: 'Try again' }).click(); const got = await resp;
    await page.waitForTimeout(1500);
    const t = await r.innerText(); const post = JSON.stringify(await got.request().postDataJSON());
    return { detail: `check body ${post.slice(0, 120)}; row: ${t.replace(/\s+/g, ' ').slice(0, 160)}`, rag: /Still no access/.test(t) ? 'PASS' : 'FAIL', error: /Still no access/.test(t) ? undefined : 'no "Still no access" note' };
  });
  if (which === 'A13') {
    await row(ctx, 'A13_REQ-315', 'A red table row still offers Request Access', async () => {
      const n = await page.locator('[data-grid-row][data-grid-state=person] button[aria-label="Request Access"]').count();
      return { detail: `request buttons=${n}`, rag: n ? 'PASS' : 'FAIL', error: n ? undefined : 'no Request Access button' };
    });
    await row(ctx, 'A13_REQ-645', 'Request sends a real UC request (the send leg)', async () => blocked(`a real request would notify ${(tableProbe?.destinations || probe?.destinations || ['the securable owner']).join(', ')}; rule 7`));
    await row(ctx, 'A13_REQ-593e', 'Request goes as the person, App as principal (identity)', async () => notRun('only observable on a real send; see A12_REQ-593e for the identity split'));
  }
  if (which === 'A15' && !clicked) {
    for (const id of ['REQ-797', 'REQ-798', 'REQ-645', 'REQ-313', 'REQ-300', 'REQ-137']) await row(ctx, `A15_${id}`, 'Refused-request dialog and Permissions page steps', async () => blocked(`the refusal dialog only appears after pressing Request Access; every red catalog has a human destination (${probe?.destinations?.join(', ')}), so pressing it would notify them; rule 7`));
  }
  if (which === 'A15' && clicked) {
    await row(ctx, 'A15_REQ-797', 'Refused request: Permission Required dialog tells the user what to do', async () => {
      const dlg = page.locator('[role=dialog]:not([data-start-wizard])'); const n = await dlg.count();
      const t = n ? (await dlg.first().innerText()).replace(/\s+/g, ' ') : '';
      const steps = await page.locator('[data-request-steps], [data-permission-steps-list]').count();
      return { detail: `dialog=${n}; steps list=${steps}; text: ${t.slice(0, 500)}`, rag: n && steps ? 'PASS' : 'FAIL', error: n && steps ? undefined : 'no dialog or no [data-request-steps]' };
    });
    await row(ctx, 'A15_REQ-798', 'Open the Permissions page link carries activeTab=permissions', async () => {
      const b = page.getByRole('button', { name: 'Open the Permissions page' });
      if (!(await b.count())) throw new Error('no "Open the Permissions page" button');
      await b.first().click(); await page.waitForTimeout(500);
      const u = await page.evaluate(() => window.__opened.slice());
      const good = u.length && /[?&]activeTab=permissions/.test(u[0]);
      return { detail: `window.open(${u[0] || ''}) (stubbed, not opened)`, rag: good ? 'PASS' : 'FAIL', error: good ? undefined : 'no activeTab=permissions url' };
    });
    await row(ctx, 'A15_REQ-645', 'Refusal wording is plain, SQL fallback present', async () => {
      const t = (await page.locator('[role=dialog]:not([data-start-wizard])').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      return { detail: t.slice(0, 300), rag: /GRANT|SQL|Advanced/i.test(t) ? 'PASS' : 'FAIL', error: /GRANT|SQL|Advanced/i.test(t) ? undefined : 'no SQL fallback in the dialog' };
    });
    await row(ctx, 'A15_REQ-313', 'SQL sits under Advanced', async () => {
      const adv = page.getByText('Advanced', { exact: false }).first();
      const n = await page.locator('[role=dialog] >> text=Advanced').count();
      if (n) await page.locator('[role=dialog] >> text=Advanced').first().click().catch(() => {});
      const sql = await page.locator('[role=dialog] >> text=/GRANT /').count();
      return { detail: `advanced=${n} grant-lines=${sql}`, rag: n && sql ? 'PASS' : 'FAIL', error: n && sql ? undefined : 'no Advanced section with GRANT text' };
    });
    await row(ctx, 'A15_REQ-300', 'Copy in the dialog copies the SQL, not prose', async () => {
      await ctx.context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
      const c = page.locator('[role=dialog]:not([data-start-wizard])').getByRole('button', { name: /^Copy/ }).first();
      if (!(await c.count())) throw new Error('no Copy button in the dialog');
      await c.click(); await page.waitForTimeout(500);
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
      return { detail: `clipboard: ${clip.slice(0, 200)}`, rag: /^\s*GRANT /i.test(clip) ? 'PASS' : 'FAIL', error: /^\s*GRANT /i.test(clip) ? undefined : 'clipboard does not start with GRANT' };
    });
    await row(ctx, 'A15_REQ-137', 'Permission failure gives SQL for an admin; REQ-131 grant dialog', async () => {
      const t = (await page.locator('[role=dialog]:not([data-start-wizard])').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      return { detail: t.slice(0, 300), rag: /admin|owner/i.test(t) ? 'PASS' : 'FAIL', error: /admin|owner/i.test(t) ? undefined : 'dialog does not mention an admin/owner' };
    });
  }
  if (which === 'A13') return;
}
async function a14(ctx) {
  const { page } = ctx;
  const phase = a.phase; const tbl = a.table; const me0 = 'amr.ali@databricks.com';
  if (phase && !['request', 'granted', 'full'].includes(phase)) throw new Error(`--phase must be request|granted|full, got ${phase}`);
  if (phase && !/^[^.\s]+\.[^.\s]+\.[^.\s]+$/.test(tbl || '')) throw new Error('--table <catalog.schema.table> is required with --phase');
  if (!phase) {
    await row(ctx, 'A14_REQ-828', 'Check Access Now after Request sent', async () => {
      await toGrid(ctx); await showLocked(page);
      const n = await page.locator('[data-check-access-now]').count();
      return blocked(`the button only renders after a Request is sent, and a real send would notify the securable owner (rule 7); present now=${n}. The granted leg also needs another principal to GRANT, which we never run (for Amr)`);
    });
    await row(ctx, 'A14_REQ-796', 'Try again beside Request after a send', async () => blocked('needs a sent request (rule 7)'));
    return;
  }
  const [cat, sch] = tbl.split('.');
  const open = async () => { await toGrid(ctx); await showLocked(page); await expand(page, cat); await expand(page, `${cat}.${sch}`); };
  const tr = () => grid(page, tbl);
  let tryAgain = 0; let sent = false;
  if (phase === 'request' || phase === 'full') {
    if (!ctx.first) return; // one press only (desktop light); other cells would resend
    await row(ctx, 'A14_REQ-828', `Request Access on ${tbl}; Check Access Now appears and the row is waiting`, async () => {
      await open();
      const who = (await me(ctx)).person?.username;
      const p = await destinationsOf(ctx, 'TABLE', tbl, who);
      note(`probe ${tbl} offered=${p.offered} dest=${p.destinations.join('|')}`);
      if (p.destinations.length !== 1 || p.destinations[0] !== me0) throw new Error(`ABORTED, nothing sent: destinations of ${tbl} are [${p.destinations.join(', ')}], not only ${me0}`);
      const r = tr();
      const rowState = await r.getAttribute('data-grid-state').catch(() => null);
      note(`row ${tbl} data-grid-state=${rowState}`);
      if (rowState !== 'person') throw new Error(`ABORTED, nothing sent: ${tbl} row state is ${rowState}, expected person (red: only the person lacks access). If 'app', the App SP cannot read it either, so the row offers no Request Access`);
      await r.locator('button[aria-label="Request Access"]').waitFor({ state: 'visible', timeout: 30000 });
      if (a.dry) { res.dry = 'A14_DRY_OK'; res.save(); note(`A14_DRY_OK ${tbl}: row state=person, Request Access visible, only destination ${me0}; nothing pressed`); return { detail: `A14_DRY_OK: state=person, Request Access visible, destination ${p.destinations.join(',')}; not pressed` }; }
      const resp = page.waitForResponse((x) => x.url().includes('/api/access-request') && !x.url().includes('/check') && x.request().method() === 'POST', { timeout: 60000 });
      await r.locator('button[aria-label="Request Access"]').click(); const got = await resp; sent = true;
      await page.waitForTimeout(2000);
      const b = await got.json().catch(() => ({}));
      tryAgain = await r.getByRole('button', { name: 'Try again' }).count();
      const btn = page.locator('[data-check-access-now] button');
      await btn.first().waitFor({ state: 'visible', timeout: 15000 });
      await btn.first().click();
      const st = page.locator(`[data-check-access-row="${tbl}"]`);
      await st.waitFor({ state: 'attached', timeout: 60000 });
      const state = await st.getAttribute('data-check-access-state');
      return { detail: `request ${got.status()} sent=${b.sent}; destination ${p.destinations.join(',')}; check-access-now present=1; state=${state}`, rag: state === 'waiting' ? 'PASS' : 'FAIL', error: state === 'waiting' ? undefined : `row state ${state}, expected waiting` };
    });
    if (phase === 'full' && a.dry) return;
    if (phase === 'full') {
      if (!sent) { note('A14_NOT_SENT: the request was not sent, so no grant is needed; ending'); res.not_sent = 'A14_NOT_SENT'; res.save(); return; }
      res.waiting = 'A14_WAITING_FOR_GRANT'; res.save(); note(`A14_WAITING_FOR_GRANT ${tbl}`);
      await row(ctx, 'A14_REQ-828_granted', `Check Access Now every 30 s until ${tbl} is granted`, async () => {
        const st = page.locator(`[data-check-access-row="${tbl}"]`); const end = Date.now() + 1000 * Number(a['wait-grant'] || 900); let state = 'none';
        for (;;) {
          await page.locator('[data-check-access-now] button').first().click();
          await page.waitForFunction(() => !document.querySelector('[data-check-access-now] button')?.disabled, null, { timeout: 60000 }).catch(() => {});
          state = await st.getAttribute('data-check-access-state').catch(() => 'none');
          if (state === 'granted' || Date.now() > end) break;
          await page.waitForTimeout(30000);
        }
        return { detail: `state=${state}`, rag: state === 'granted' ? 'PASS' : 'FAIL', error: state === 'granted' ? undefined : `not granted within ${a['wait-grant'] || 900} s, last state ${state}` };
      }, { settle: 100 });
      await row(ctx, 'A14_REQ-796', 'Try again beside Request after a send (seen right after the send)', async () => ({ detail: `Try again=${tryAgain}`, rag: tryAgain ? 'PASS' : 'FAIL', error: tryAgain ? undefined : 'no Try again beside Request after the send' }));
      return;
    }
    await row(ctx, 'A14_REQ-796', 'Try again beside Request after a send', async () => ({ detail: `Try again=${tryAgain}`, rag: tryAgain ? 'PASS' : 'FAIL', error: tryAgain ? undefined : 'no Try again beside Request after the send' }));
    return;
  }
  // granted: needs the same page that sent the request (the sent list is in memory), so a fresh page has no button.
  await row(ctx, 'A14_REQ-828', `Check Access Now: ${tbl} row is granted`, async () => {
    await open();
    const n = await page.locator('[data-check-access-now]').count();
    if (!n) throw new Error('no [data-check-access-now]: the requested list lives in page memory (lib/accessRequest.js:14), so a new page after the grant has none');
    await page.locator('[data-check-access-now] button').first().click();
    const st = page.locator(`[data-check-access-row="${tbl}"]`);
    await st.waitFor({ state: 'attached', timeout: 60000 });
    await page.waitForFunction((t) => document.querySelector(`[data-check-access-row="${t}"]`)?.getAttribute('data-check-access-state') !== null, tbl);
    const state = await st.getAttribute('data-check-access-state');
    return { detail: `state=${state}`, rag: state === 'granted' ? 'PASS' : 'FAIL', error: state === 'granted' ? undefined : `row state ${state}, expected granted` };
  });
}

// ---- A16: unreadable table in the pick ----
async function a16(ctx) {
  const { page } = ctx; let noted = false; let bodies0 = 0;
  await row(ctx, 'A16_REQ-825', 'Pick a schema holding tables the App cannot read; the run check names them', async () => {
    await toGrid(ctx); await expand(page, RED_TABLES[0]);
    bodies0 = ctx.bodies.length;
    const chk = page.waitForResponse((x) => x.url().includes('/api/run/check'), { timeout: 90000 }); chk.catch(() => {});
    await page.getByRole('checkbox', { name: RED_TABLES[1], exact: true }).check();
    const got = await chk; const b = await got.json().catch(() => ({}));
    const n = (b.unreadable_all || b.unreadable || []).length;
    return { detail: `run check ${got.status()} unreadable=${n} error=${String(b.error || '').slice(0, 120)}; ${await page.locator('[data-wiz-selection-counts]').innerText().catch(() => '')}`, rag: n ? 'PASS' : 'FAIL', error: n ? undefined : 'run check named no unreadable table', expected4xx: got.status() >= 400 };
  });
  await row(ctx, 'A16_REQ-826', 'Note says request access or leave them out; Next stays disabled', async () => {
    noted = await page.locator('[data-data-access-note]').waitFor({ state: 'attached', timeout: 30000 }).then(() => true, () => false);
    const dis = await page.getByRole('button', { name: 'Next', exact: true }).isDisabled();
    if (!noted) throw new Error(`no [data-data-access-note] 30 s after the run check named unreadable tables; Next disabled=${dis}; wizard checks: ${(await page.locator('[data-wiz-check]').allInnerTexts()).join(' | ').slice(0, 200)}`);
    const n = (await page.locator('[data-data-access-note]').innerText()).replace(/\s+/g, ' ');
    const leave = await page.getByRole('button', { name: 'Leave them out' }).count();
    const reqBtn = await page.locator('[data-data-access-note]').getByRole('button', { name: 'Request Access' }).count();
    const ok = /need access/.test(n) && /Request Access first, or choose other tables you can read/.test(n) && dis && leave && reqBtn;
    return { detail: `${n.slice(0, 250)} | nextDisabled=${dis} leave=${leave} request=${reqBtn}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'note/Next/Leave/Request not as REQ-826' };
  });
  await row(ctx, 'A16_REQ-AUD-04', 'Leave them out clears the note (local only)', async () => {
    if (!noted) return notRun('the access note never appeared (see A16_REQ-826)');
    await page.getByRole('button', { name: 'Leave them out' }).click(); await page.waitForTimeout(2000);
    const gone = !(await page.locator('[data-data-access-note]').count());
    return { detail: `note gone=${gone}`, rag: gone ? 'PASS' : 'FAIL', error: gone ? undefined : 'note still shown after Leave them out' };
  });
  await row(ctx, 'A16_REQ-417', 'Discover stops at Permission Required though SP has grants', async () => notRun('needs a launch; this walk never launches'));
  await row(ctx, 'A16_REQ-422', 'Model endpoint PERMISSION_DENIED', async () => notRun('needs a launch; this walk never launches'));
}

// ---- A11: whole schema to Review ----
async function a11(ctx) {
  const { page } = ctx; const tbl = async (n) => page.getByRole('checkbox', { name: n, exact: true });
  const counts = async (want = /\d+ tables?/) => { for (let k = 0; k < 30; k++) { const t = await page.locator('[data-wiz-selection-counts]').innerText().catch(() => ''); if (want.test(t)) return t; await page.waitForTimeout(2000); } return page.locator('[data-wiz-selection-counts]').innerText().catch(() => ''); };
  const indet = (n) => page.getByRole('checkbox', { name: n, exact: true }).evaluate((e) => e.indeterminate);
  let tables = [];
  await row(ctx, 'A11_REQ-140', 'Ticking one table leaves schema and catalog ticks partial', async () => {
    await toGrid(ctx); await expand(page, 'inspire_kinds_rc7'); await visible(grid(page, WALK), 60000); await expand(page, WALK);
    tables = await page.evaluate((w) => [...document.querySelectorAll('[data-grid-row]')].map((r) => r.getAttribute('data-grid-row')).filter((n) => n.startsWith(w + '.')), WALK);
    await (await tbl(tables[0])).check(); await page.waitForTimeout(1500);
    const s = await indet(WALK), c = await indet('inspire_kinds_rc7');
    return { detail: `tables in schema=${tables.length}; schema indeterminate=${s}; catalog indeterminate=${c}; ${await counts()}`, rag: s && c ? 'PASS' : 'FAIL', error: s && c ? undefined : 'parent ticks not partial' };
  });
  await row(ctx, 'A11_REQ-283', 'Whole schema: counts say 1 schema and its tables; untick one table updates', async () => {
    await (await tbl(WALK)).check(); const all = await counts(/1 schema.*\d+ tables?/);
    await (await tbl(tables[0])).uncheck(); const part = await counts(/^\d+ tables?/); const s = await indet(WALK);
    await (await tbl(WALK)).check(); const again = await counts(/1 schema.*\d+ tables?/);
    const ok = /1 schema/.test(all) && /\d+ tables?/.test(all) && s && /\d+ tables?/.test(part) && part !== all && /1 schema/.test(again);
    return { detail: `whole: ${all} | one off: ${part} | back: ${again}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'counts not as REQ-283' };
  });
  await row(ctx, 'A11_REQ-370', 'Data Management on whole catalog', async () => notRun('belongs to the Data Management CUJs (A19/A42)'));
  await row(ctx, 'A11_REQ-164', 'Whole-schema launch does not stay on Starting the run', async () => notRun('needs a launch; this walk never launches'));
  await row(ctx, 'A11_REQ-188', 'Monitor after a whole-schema launch', async () => notRun('needs a launch; this walk never launches'));
  if (!ctx.first) return;
  await row(ctx, 'A11_REVIEW', 'Next through Classify, Links, Filters, Domains to Review without a stall', async () => {
    const t0 = Date.now(); const trail = [];
    for (const step of ['tree', 'links', 'filters', 'domains', 'review']) {
      const b = page.getByRole('button', { name: 'Next', exact: true });
      for (let k = 0; k < (step === 'links' ? 20 : 150) && (await b.isDisabled()); k++) await page.waitForTimeout(4000);
      if (step === 'links' && (await b.isDisabled())) { // Classify left the walk schema out as a technical schema: put it back in (a user's own choice)
        await page.getByRole('button', { name: 'Select all', exact: true }).nth(1).click();
        await page.getByRole('button', { name: 'Include selected' }).click(); trail.push('classify-included-by-hand');
        for (let k = 0; k < 30 && (await b.isDisabled()); k++) await page.waitForTimeout(2000);
      }
      if (await b.isDisabled()) throw new Error(`Next never enabled before ${step} after ${Math.round((Date.now() - t0) / 1000)} s; ${(await text(page)).slice(0, 200)}`);
      await b.click(); await page.locator(`[data-wiz-step=${step}]`).first().waitFor({ state: 'visible', timeout: 120000 }); trail.push(`${step}@${Math.round((Date.now() - t0) / 1000)}s`);
      await page.waitForTimeout(3000);
    }
    const t = await text(page);
    if (/Starting the run/.test(t)) throw new Error('Starting the run shown on Review');
    return { detail: trail.join(' '), settle: 3000 };
  });
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
}

const table = { A11: a11, A12: a12, A13: (c) => a13_15(c, 'A13'), A14: a14, A15: (c) => a13_15(c, 'A15'), A16: a16 };
if (cuj === 'explore') {
  const browser = await launch();
  const ctx = await openContext(browser, {});
  const { page } = ctx;
  const dump = async (name) => {
    const c = await page.evaluate(() => [...(document.querySelector('[data-start-wizard]')||document).querySelectorAll('[data-grid-row], button, input[type=checkbox]')].filter((e) => e.offsetParent !== null)
      .map((e) => `${e.tagName.toLowerCase()}|${e.getAttribute('data-grid-row') || ''}|${e.getAttribute('data-grid-state') || ''}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 90)}`));
    appendFileSync(`${out}/explore.txt`, `\n=== ${name} ${page.url().replace(APP, '')}\nTEXT: ${(await text(page)).replace(/\n+/g, ' / ').slice(0, 400)}\n${c.slice(0, 150).join('\n')}\n`);
    await page.screenshot({ path: `${out}/shots/X_${name}.png` });
  };
  const step = async (n, f) => { try { await f(); } catch (e) { appendFileSync(`${out}/explore.txt`, `\nSTEPFAIL ${n}: ${e.message.split('\n')[0].slice(0, 300)}\n`); } };
  const next = async () => { await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2500); };
  await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await step('wiz', async () => {
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('c47a_access explore');
    await next(); await page.locator('[data-wiz-path=discover]').click(); await next();
    await page.locator('[data-wiz-kind=choose]').click(); await visible(page.locator('[data-catalog-grid]'), 240000); await settle(page, 3000); await dump('grid');
    const t = page.locator('[data-grid-locked-toggle]'); if (await t.count()) { await t.click(); await settle(page, 1000); await dump('locked'); }
  });
  for (const n of (a.expand || '').split(',').filter(Boolean)) await step('exp_' + n, async () => { await page.getByRole('button', { name: `Expand ${n}`, exact: true }).click(); await settle(page, 4000); await dump('exp_' + n); });
  const get = async (path) => { const r = await ctx.context.request.get(APP + path); let j = null; try { j = await r.json(); } catch (e) { /* not json */ } return { status: r.status(), j }; };
  const log = (m) => appendFileSync(`${out}/explore.txt`, `\n${m}\n`);
  const me = await get('/api/me'); log(`ME ${me.status} ${JSON.stringify(me.j).slice(0, 300)}`);
  const cats = await get('/api/catalogs?warehouse_id=&include_unreadable=1'); log(`CATS ${cats.status} n=${cats.j?.catalogs?.length} sample=${JSON.stringify((cats.j?.catalogs || []).slice(0, 2))}`);
  for (const c of (cats.j?.catalogs || []).filter((x) => x.readable !== false).slice(0, 40)) {
    const sc = await get(`/api/catalogs/${encodeURIComponent(c.name)}/schemas?warehouse_id=&include_unreadable=1`);
    const list = sc.j?.schemas || [];
    const bad = list.filter((x) => x.readable === false || x.inspire_readable === false || x.request === 'person');
    log(`SCHEMAS ${c.name} ${sc.status} n=${list.length} notok=${bad.length} ${JSON.stringify(bad.slice(0, 2))}`);
    for (const sch of bad.slice(0, 1)) { const t = await get(`/api/tables/${encodeURIComponent(c.name)}/${encodeURIComponent(sch.name)}?warehouse_id=&include_unreadable=1`); log(`TABLES ${sch.name} ${t.status} n=${t.j?.tables?.length} ${JSON.stringify((t.j?.tables || []).slice(0, 2))}`); }
    for (const sch of list.filter((x) => !bad.includes(x)).slice(0, 25)) { const t = await get(`/api/tables/${encodeURIComponent(c.name)}/${encodeURIComponent(sch.name)}?warehouse_id=&include_unreadable=1`); const tb = (t.j?.tables || []).filter((x) => x.readable === false || x.inspire_readable === false || x.request === 'person'); if (tb.length) log(`MIXED ${c.name}.${sch.name} tables=${t.j.tables.length} notok=${tb.length} ${JSON.stringify(tb.slice(0, 2))}`); }
  }
  res.save(); await browser.close(); process.exit(0);
}
if (cuj !== 'explore') {
  if (!table[cuj]) throw new Error(`unknown --cuj ${cuj}`);
  await cellLoop(table[cuj]);
}
