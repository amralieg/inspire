// C47-CUJ-C05 (REQ-801, REQ-273, REQ-101, REQ-595e, REQ-145): start ONE build of a sibling use case, press Stop while it runs, walk the failed card. NEVER presses Try again, never uninstalls.
// Phases (--phase):
//   run     (default) desktop light: Home > Get Started > run > Build tab > sibling > wizard (Standard) > RULE 7 > Build it Now > wait [data-stop-build] > Stop > poll > failed-card rows;
//           then the failed-card rows repeated read-only in desktop dark, phone light, phone dark (Build page reopened on the same use case).
//   recheck read-only: only reopens the Build page of --sibling and walks the failed-card rows in the 4-cell matrix (no build, no Stop).
// Args: --session <id> --sibling "<name>" [--allow_unprefixed 1] [--phase run|recheck]
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out || process.env.WALK_OUT || '.';
const phase = a.phase || 'run';
const session = a.session || '';
const SIB = String(a.sibling || '').trim();
const res = results(out, { walk: `cujc_buildlife_stop-${phase}`, phase, session, sibling: SIB });
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
const REFUSED = ['Flag Duplicate Sales Entries', 'Flag Unusual Sales Transactions', 'Coach Underperforming Franchises', 'Recall Lapsed Customers'];
if (!session || !SIB) throw new Error('--session and --sibling are required');
if (REFUSED.includes(SIB)) throw new Error(`refusing: "${SIB}" is one of the reserved use cases`);
if (!SIB.startsWith('c47c_') && a.allow_unprefixed !== '1') throw new Error('refusing: --sibling needs --allow_unprefixed 1 (own use case names carry no c47c_ prefix)');
if (!['run', 'recheck'].includes(phase)) throw new Error('--phase run|recheck');
const CELLS = [['desktop', 'light'], ['desktop', 'dark'], ['phone', 'light'], ['phone', 'dark']];
const browser = await launch();
const state = { ucId: null, runId: null, stopSeen: false, stopClicked: false, failed: false, blocked: null };

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const visible = (loc, ms = 30000) => loc.first().waitFor({ state: 'visible', timeout: ms });
// Guard: this walk never builds again. Every click goes through here.
const click = async (loc) => {
  const t = ((await loc.first().innerText().catch(() => '')) || '').trim();
  if (/^Try again/i.test(t)) throw new Error(`REFUSED click on "${t}": this walk never presses Try again`);
  await loc.first().click(); await settle(loc.page(), 1500);
};
const body = (page) => page.locator('body').innerText();
const save = (name, txt) => writeFileSync(`${out}/${name}`, txt);
const overlaps = (page, scope) => page.evaluate((sel) => {
  const vw = document.documentElement.clientWidth;
  const root = (sel && document.querySelector(sel)) || document;
  const label = (e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 25);
  const els = [...root.querySelectorAll('button, a[href], input[type=checkbox], [role=tab]')].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 0);
  const bad = [];
  for (let i = 0; i < els.length; i++) {
    const A = els[i].getBoundingClientRect();
    if (A.right > vw + 1 && !els[i].closest('.overflow-x-auto, .overflow-auto')) bad.push(`out:${label(els[i])}`);
    for (let j = i + 1; j < els.length; j++) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const B = els[j].getBoundingClientRect();
      if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 2 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 2) bad.push(`${label(els[i])} x ${label(els[j])}`);
    }
  }
  return bad.slice(0, 8);
}, scope || null);

async function toBuild(ctx) {
  const { page } = ctx; let via = 'product link';
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await click(page.getByRole('button', { name: 'Get Started' }));
  const link = page.locator(`a[href*="${session}"], [data-session-id="${session}"], :text("${session}")`).first();
  if (await link.isVisible().catch(() => false)) await click(link);
  else { via = 'FALLBACK hash route (no run link found from Get Started)'; await page.goto(`${APP}/#/review/${encodeURIComponent(session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000); }
  await page.getByRole('button', { name: /^04\b/ }).click({ timeout: 60000 });
  await page.locator('[data-implement-rail]').first().waitFor({ timeout: 120000 });
  await settle(page, 2500);
  return via;
}
const railItem = (page) => page.locator('[data-implement-rail] button', { hasText: SIB }).first();
async function selectSib(page) {
  const it = railItem(page); await it.scrollIntoViewIfNeeded().catch(() => {}); await it.waitFor({ timeout: 60000 }); await it.click(); await settle(page, 2500);
  const ids = await it.evaluate((e) => { const o = {}; for (const el of [e, e.parentElement, e.closest('[data-use-case-id],[data-uc-id],[data-id]')]) if (el) for (const at of el.attributes) if (/^data-.*id/i.test(at.name)) o[at.name] = at.value; return o; }).catch(() => ({}));
  state.ucId = state.ucId || JSON.stringify(ids) + ' ' + page.url().replace(APP, '');
}
// Reopen the Build page on the same use case: reload; when the rail is gone walk Home again.
async function reopen(ctx) {
  const { page } = ctx;
  await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(page, 4000);
  if (!(await page.locator('[data-implement-rail]').first().isVisible().catch(() => false))) {
    if (!(await page.getByRole('button', { name: /^04\b/ }).count())) await toBuild(ctx);
    else { await page.getByRole('button', { name: /^04\b/ }).first().click(); await page.locator('[data-implement-rail]').first().waitFor({ timeout: 120000 }); }
  }
  await selectSib(page);
}
const failedSection = (page) => page.locator('section[aria-label="Build failed"]').first();
const jobHref = (page) => page.locator('[data-build-job-link]').first().getAttribute('href').catch(() => null);
const noteRun = async (page) => { const h = await jobHref(page); const m = h && h.match(/runs?\/(\d+)/); if (m) state.runId = m[1]; return h; };

async function buildAndStop(ctx) {
  const { page } = ctx;
  await row(ctx, 'C05_01_build', 'Home > Get Started > run > Build tab (step 04)', async () => { const via = await toBuild(ctx); return { detail: via, rag: via.startsWith('FALLBACK') ? 'AMBER' : 'PASS', cause: via.startsWith('FALLBACK') ? 'no run link on Get Started' : undefined }; });
  await row(ctx, 'C05_02_select', `Select sibling "${SIB}" in the rail: Start Use Case MVP with Genie offered`, async () => {
    await selectSib(page);
    const b = page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).first(); await b.waitFor({ timeout: 120000 });
    save('sibling_before_build.txt', await body(page));
    return { detail: `use case ${state.ucId}` };
  });
  await row(ctx, 'C05_03_wizard', 'Start Use Case MVP with Genie opens the wizard', async () => {
    await click(page.getByRole('button', { name: 'Start Use Case MVP with Genie' })); await page.locator('[role=dialog]').last().waitFor({ timeout: 30000 }); await settle(page, 4000);
  });
  let built = false;
  for (let i = 1; i <= 14 && !built; i++) {
    const r = await row(ctx, `C05_${String(10 + i)}_step`, `Wizard step ${i}`, async () => {
      const dlg = page.locator('[role=dialog]').last();
      const t = (await dlg.innerText()).replace(/\n+/g, ' / ');
      appendFileSync(`${out}/steps.txt`, `\n=== step${i}\n${t.slice(0, 1800)}\n`);
      // Standard path; a "Create a new App" vs "Joins ..." choice is recorded and its default kept (nothing clicked).
      const choice = t.match(/Create a new App|Joins [^/]{0,80}/g);
      if (choice) note(`step${i} App choice text: ${[...new Set(choice)].join(' | ')} ; checked=${JSON.stringify(await dlg.locator('input[type=radio]:checked, [role=radio][aria-checked=true]').evaluateAll((l) => l.map((x) => (x.closest('label') || x.parentElement).innerText.trim().slice(0, 80))).catch(() => []))}`);
      const std = dlg.getByRole('button', { name: /^Standard\b/ }).or(dlg.getByRole('radio', { name: /^Standard\b/ }));
      if (await std.count()) { await std.first().click().catch(() => {}); note(`step${i}: took Standard path`); await page.waitForTimeout(1000); }
      await dlg.getByRole('button', { name: /^(All Good, Build it Now|Next|Back to summary)/ }).first().waitFor({ timeout: 120000 }).catch(() => {});
      if (await dlg.getByRole('button', { name: 'All Good, Build it Now' }).count()) { built = true; return { detail: 'Build step reached' }; }
      const nx = dlg.getByRole('button', { name: /^(Next|Back to summary)/ }).last();
      for (let k = 0; k < 60 && (await nx.isDisabled()); k++) await page.waitForTimeout(3000);
      if (await nx.isDisabled()) throw new Error('Next stays disabled');
      await nx.click(); await settle(page, 2500);
    }, { settle: 1500 });
    if (r.error) break;
  }
  if (!built) throw new Error('never reached the Build step');
  await row(ctx, 'C05_40_failure_email', 'RULE 7: clear failure emails, assert empty', async () => {
    const dlg = page.locator('[role=dialog]').last();
    const ch = dlg.getByRole('button', { name: 'Change failure emails' }); if (await ch.count()) { await ch.first().click(); await page.waitForTimeout(800); }
    const f = dlg.getByLabel(/^Failure emails/); await f.first().scrollIntoViewIfNeeded();
    const before = await f.first().inputValue().catch(() => '(no input)');
    await f.first().fill(''); await f.first().blur(); await page.waitForTimeout(800);
    for (let k = 0; k < 10; k++) { const rm = dlg.locator('[aria-label^="Remove "]'); if (!(await rm.count())) break; await rm.first().click().catch(() => {}); }
    const after = await f.first().inputValue().catch(() => '(no input)');
    note(`failure emails before="${before}" after="${after}"`);
    if (after !== '') throw new Error(`failure-email field not empty: "${after}"`);
    return { before, after };
  });
  await row(ctx, 'C05_41_submit', 'All Good, Build it Now (sibling, emails empty): ONE build', async () => {
    const dlg = page.locator('[role=dialog]').last();
    const emails = await dlg.locator('input').evaluateAll((l) => l.filter((x) => x.offsetParent && /mail/i.test(x.getAttribute('aria-label') || x.placeholder || '')).map((x) => `${x.getAttribute('aria-label') || x.placeholder}=${x.value}`));
    if (emails.some((e) => !/=$/.test(e))) throw new Error(`RULE 7: email input not empty at submit: ${JSON.stringify(emails)}`);
    const b = dlg.getByRole('button', { name: 'All Good, Build it Now' });
    for (let k = 0; k < 60 && (await b.isDisabled()); k++) await page.waitForTimeout(3000);
    if (await b.isDisabled()) throw new Error('Build it Now stays disabled');
    await b.click(); await page.waitForTimeout(15000); // exactly one press; never repeated
    save('after_submit.txt', await body(page));
    return { emails };
  }, { settle: 3000 });
  await row(ctx, 'C05_42_stop_button', 'Wait for [data-stop-build] (needs a numeric implement_run_id), up to 15 min', async () => {
    const t0 = Date.now(); let seen = false;
    while (Date.now() - t0 < 15 * 60000) {
      if (await page.locator('[data-stop-build]').first().isVisible().catch(() => false)) { seen = true; break; }
      await page.waitForTimeout(20000);
      if (Math.floor((Date.now() - t0) / 20000) % 3 === 2) await reopen(ctx).catch((e) => note(`reopen: ${e.message.slice(0, 120)}`));
    }
    state.stopSeen = seen; const href = await noteRun(page);
    note(`stop button seen=${seen} job link=${href} run=${state.runId}`);
    save('before_stop.txt', await body(page));
    return { detail: `seen=${seen} run_id=${state.runId} link=${href}`, rag: seen ? 'PASS' : 'FAIL', cause: seen ? undefined : 'no [data-stop-build] within 15 min of Build it Now (run id never written, or build ended)' };
  });
  if (!state.stopSeen) return;
  await row(ctx, 'C05_43_stop', 'Press Stop the build (confirm if asked)', async () => {
    await noteRun(page);
    await page.locator('[data-stop-build]').first().click(); state.stopClicked = true; await page.waitForTimeout(2500);
    const dlg = page.locator('[role=dialog]').last();
    if (await dlg.isVisible().catch(() => false)) {
      const t = (await dlg.innerText()).replace(/\n+/g, ' / '); note(`stop confirm dialog: ${t.slice(0, 400)}`);
      const ok = dlg.getByRole('button', { name: /^(Stop|Yes|Confirm|Stop the build)/ }).last();
      if (await ok.count()) await ok.click(); else note('stop dialog has no confirm button, left as is');
    }
    await page.waitForTimeout(5000);
    const t = await body(page); save('after_stop_click.txt', t);
    const refused = t.match(/go\/inspire did not stop the build[^\n]*/);
    if (refused) { state.blocked = refused[0]; return { detail: `BLOCKED: ${refused[0]}`, rag: 'FAIL', cause: 'cancel refused for the walk SP' }; }
    return { detail: `stop pressed; run=${state.runId}` };
  }, { settle: 2000 });
  if (state.blocked) return;
  await row(ctx, 'C05_44_poll', 'Poll the Build card (reload every 60 s, up to 20 min) until Build failed / Stopped', async () => {
    const t0 = Date.now(); let last = '';
    while (Date.now() - t0 < 20 * 60000) {
      await noteRun(page);
      const t = await body(page); const sec = await failedSection(page).isVisible().catch(() => false);
      const chip = /\bStopped\b/.test(t) || /The build stopped/.test(t);
      const ref = t.match(/go\/inspire did not stop the build[^\n]*/);
      if (ref) { state.blocked = ref[0]; break; }
      const snip = t.replace(/\s+/g, ' ').slice(0, 200); if (snip !== last) { note(`poll: failedSection=${sec} stoppedText=${chip}`); last = snip; }
      if (sec || chip) { state.failed = true; break; }
      await page.waitForTimeout(60000); await reopen(ctx).catch((e) => note(`reopen: ${e.message.slice(0, 120)}`));
    }
    save('after_poll.txt', await body(page));
    return { detail: state.failed ? `failed card shown; run=${state.runId}` : state.blocked ? `BLOCKED: ${state.blocked}` : 'no failed card after 20 min', rag: state.failed ? 'PASS' : 'FAIL',
      cause: state.failed ? undefined : state.blocked ? 'cancel refused: BLOCKED' : 'Stop pressed but the card never showed failed/stopped: see after_poll.txt' };
  });
}

// The failed-card rows. Read-only; Try again is asserted, never clicked.
async function failedRows(ctx, first) {
  const { page, viewport, theme } = ctx; const tag = `${viewport}_${theme}`;
  await row(ctx, 'C05_50_banner', 'REQ-801: Build failed banner shows (heading, step, reason)', async () => {
    const s = failedSection(page); await visible(s, 60000); await s.scrollIntoViewIfNeeded().catch(() => {});
    const t = (await s.innerText()).replace(/\n+/g, ' / '); save(`banner_${tag}.txt`, t);
    const chip = /\bStopped\b|\bFailed\b/.test(await body(page));
    return { detail: `banner="${t.slice(0, 400)}" chip=${chip}`, rag: chip ? 'PASS' : 'AMBER', cause: chip ? undefined : 'no Stopped/Failed chip text on the page' };
  });
  await row(ctx, 'C05_51_try_again', 'REQ-101: Try again is OFFERED (present, enabled); NOT pressed', async () => {
    const b = failedSection(page).getByRole('button', { name: /^Try again/ }); const n = await b.count();
    const en = n ? await b.first().isEnabled() : false;
    return { detail: `try_again_count=${n} enabled=${en} (never clicked)`, rag: n && en ? 'PASS' : 'FAIL', cause: n ? (en ? undefined : 'Try again is disabled') : 'no Try again in the failed banner' };
  });
  await row(ctx, 'C05_52_change_choices', 'REQ-273: Change choices and build again present; opens the wizard with previous choices; cancelled, never built', async () => {
    const b = page.locator('[data-change-choices]').first(); const n = await page.locator('[data-change-choices]').count();
    const label = n ? (await b.innerText()).trim() : '';
    if (!n || !first) return { detail: `present=${n} label="${label}"${first ? '' : ' (not opened in this cell)'}`, rag: n ? 'PASS' : 'FAIL', cause: n ? undefined : 'no [data-change-choices] on the failed card' };
    await click(b); const dlg = page.locator('[role=dialog]').last(); await dlg.waitFor({ timeout: 30000 }); await settle(page, 3000);
    const t = (await dlg.innerText()).replace(/\n+/g, ' / '); save(`change_choices_wizard_${tag}.txt`, t);
    const prev = t.includes(SIB) || /v\d+/.test(t);
    const c = dlg.getByRole('button', { name: /^(Cancel|Close)/ }).first();
    if (await c.count()) await c.click(); else await page.keyboard.press('Escape');
    await settle(page, 1500);
    const dis = page.getByRole('button', { name: /^(Discard|Leave|Yes, cancel|Close without)/ }); if (await page.getByRole('dialog').count() && await dis.count()) { await dis.first().click(); await settle(page, 1500); }
    const left = await page.getByRole('dialog').count();
    return { detail: `label="${label}" wizard opened, names use case/version=${prev}, dialogs left=${left}; wizard text in file`, rag: !left ? 'PASS' : 'FAIL', cause: left ? 'wizard did not close' : undefined };
  });
  await row(ctx, 'C05_53_report', 'REQ-595e: Report issue dialog; record which pieces the text carries', async () => {
    const b = page.locator('button[data-diagnostics-report]').first(); await visible(b, 30000); await click(b);
    const dlg = page.locator('[data-diagnostics-dialog]').first(); await dlg.waitFor({ timeout: 30000 });
    const txt = await page.locator('[data-diagnostics-text]').first().innerText().catch(() => ''); save(`diagnostics_${tag}.txt`, txt);
    const has = { copy: await page.locator('[data-diagnostics-copy]').count(), github: await page.locator('[data-diagnostics-github]').count() };
    const pieces = { runId: /run[ _-]?id|runs?\/\d{5,}|\b\d{9,}\b/i.test(txt), jobLink: /https?:\/\/\S*(jobs|runs)\S*/i.test(txt), stage: /stage|step/i.test(txt), errorText: /error|stopped|failed|exception/i.test(txt), version: /\bv\d+\b|version/i.test(txt) };
    const missing = Object.entries(pieces).filter(([, v]) => !v).map(([k]) => k);
    const c = dlg.getByRole('button', { name: /^(Close|Done)/ }).first(); if (await c.count()) await c.click(); else await page.keyboard.press('Escape'); await settle(page, 1200);
    const left = await page.locator('[data-diagnostics-dialog]').count();
    return { detail: `chars=${txt.length} pieces=${JSON.stringify(pieces)} MISSING=[${missing.join(',')}] buttons=${JSON.stringify(has)} closed=${!left} text in diagnostics_${tag}.txt`, rag: txt && has.copy && has.github && !left ? (missing.length ? 'AMBER' : 'PASS') : 'FAIL', cause: !txt ? 'empty report' : missing.length ? `report lacks: ${missing.join(', ')}` : undefined };
  });
  await row(ctx, 'C05_54_no_start_again', 'REQ-273: no Start again / Start Use Case MVP with Genie button on the failed built card', async () => {
    const n = await page.getByRole('button', { name: /Start again|Start Use Case MVP with Genie/ }).count();
    return { detail: `start_buttons=${n}`, rag: n ? 'FAIL' : 'PASS', cause: n ? 'a Start button is offered on the failed built card' : undefined };
  });
  await row(ctx, 'C05_55_overlap', 'REQ-145: no overlapping buttons on the failed card page', async () => {
    const ov = await overlaps(page, null);
    return { detail: `overlaps=${JSON.stringify(ov)}`, rag: ov.length ? 'FAIL' : 'PASS', cause: ov.length ? 'REQ-145 overlap/out of viewport' : undefined };
  });
}

for (const [i, [viewport, theme]] of CELLS.entries()) {
  const ctx = await openContext(browser, { viewport, theme }); ctx.viewport = viewport; ctx.theme = theme; ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  try {
    if (phase === 'run' && i === 0) await buildAndStop(ctx);
    else {
      await row(ctx, 'C05_49_reopen', `Reopen the Build page on "${SIB}"`, async () => { const via = await toBuild(ctx); await selectSib(ctx.page); await noteRun(ctx.page); return { detail: via, rag: via.startsWith('FALLBACK') ? 'AMBER' : 'PASS' }; });
    }
    if (phase === 'recheck' || state.failed) await failedRows(ctx, i === 0);
    else if (i === 0) note(`no failed card: skipping failed-card rows (blocked=${state.blocked})`);
    if (phase === 'run' && !state.failed) { await ctx.context.close(); break; }
  } catch (e) { note(`cell ${viewport}/${theme} stopped: ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
note(`RESULT use case id: ${state.ucId}; job run id of the stopped build: ${state.runId}; stop seen=${state.stopSeen} clicked=${state.stopClicked} failed=${state.failed} blocked=${state.blocked || 'no'}`);
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
