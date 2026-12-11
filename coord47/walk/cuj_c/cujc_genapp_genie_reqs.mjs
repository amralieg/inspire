// CUJ-C genapp slice "MVP App: Ask Genie" (37 REQ rows of coord47/ws/walklist/cuj_c_genapp.md): one live, read-only check per REQ on the generated App.
// Row ids R_REQ-<n>. Table REQ -> row -> selector: coord47/ws/cuj_c_genapp_g1.md. Selector reference: coord47/ws/cuj_c_genapp_b.md (C08, C09).
// Usage: --out DIR --session SID [--usecase NAME_RE] [--app URL (generated App; default: href of the use case's App tile)] [--cells desktop:light,phone:dark]
// Each distinct Genie question is asked once per cell; several REQ rows judge the same answer. Genie questions only: nothing is saved, confirmed, marked or deleted.
// Nothing the walk cannot see in the browser is PASS: those rows are AMBER with the reason (build-time / Jobs API / needs a build).
import { appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = String(a.session || '');
const res = results(out, { walk: 'genapp-genie-reqs', session });
const browser = await launch();
const CELLS = a.cells ? String(a.cells).split(',').map((c) => c.split(':')) : ['desktop', 'phone'].flatMap((v) => THEMES.map((t) => [v, t]));
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = { session, apps: {} };
const save = () => { res.meta = meta; res.save(); };
const text = (page) => page.locator('body').innerText();
const visible = (loc, ms = 20000) => loc.first().waitFor({ state: 'visible', timeout: ms });
const flat = (s) => String(s).replace(/\s+/g, ' ').trim();

// One row: fn may return { rag, detail, cause }. The row owns the errors of ITS page(s): ctx.log (Inspire) and ctx.alog (generated App).
async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const target = opts.page ? opts.page() : page;
  const logs = [[log, mark(log)]];
  if (ctx.alog) logs.push([ctx.alog, mark(ctx.alog)]);
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(target, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await target.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  const sl = logs.map(([l, m]) => since(l, m));
  for (const k of ['consoleErrors', 'pageErrors', 'badResponses', 'failedRequests']) r[k] = sl.flatMap((s) => s[k]);
  r.url = target.url().slice(0, 160);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const amber = (ctx, n, title, why, opts) => row(ctx, `R_REQ-${n}`, title, async () => ({ rag: 'AMBER', cause: why, detail: why }), opts);

// Home > Get Started > Open run (the run of --session) > Build tab. Real clicks only (same as cujc_appassets.mjs).
async function toBuild(ctx) {
  const { page } = ctx;
  await row(ctx, 'N01_home', 'Home to Get Started', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  });
  await row(ctx, 'N02_openrun', 'Open the run of the session', async () => {
    const btns = page.getByRole('button', { name: /^Open run / });
    const n = await btns.count();
    for (let i = 0; i < n; i++) {
      await btns.nth(i).click(); await settle(page, 3000);
      if (!session || page.url().includes(session)) return { detail: `opened #${i} of ${n}` };
      await page.goBack(); await settle(page, 2000);
    }
    throw new Error(`no Open run button leads to session ${session} (${n} buttons)`);
  });
  await row(ctx, 'N03_build', 'Build tab', async () => {
    await page.getByRole('button', { name: /^04 Build$/ }).first().click(); await settle(page, 4000);
    await visible(page.locator('[data-implement-actions], [data-use-case-pane]'));
  });
}
async function pickUseCase(ctx) {
  const { page } = ctx;
  const nav = page.locator('nav[aria-label="Use cases"]');
  const items = a.usecase ? nav.locator('button').filter({ hasText: new RegExp(a.usecase, 'i') }) : nav.locator('section[aria-label="Ready"] button');
  if (!(await items.count())) throw new Error(`no rail item for ${a.usecase || 'the Ready group'}`);
  await items.first().click(); await settle(page, 3000);
  await visible(page.locator('[data-asset-tiles]'), 30000);
}

// Inspire side (read only): REQ-091 side-panel asset filter, REQ-066 main bundle size; also finds the generated App URL.
async function inspireRows(ctx) {
  const { page } = ctx;
  await row(ctx, 'R_REQ-091', 'Build page side panel: Apps/Dashboards/Genie/Alerts/Notebooks filters; ticking one filters the use case list, unticking restores', async () => {
    await pickUseCase(ctx);
    const app = await page.locator('[data-asset-tile="app"] a[data-tile-open="asset"]').first().getAttribute('href').catch(() => null);
    if (app) meta.apps.generated = app;
    const filters = await page.locator('[data-asset-filter]').evaluateAll((l) => l.map((e) => [e.getAttribute('data-asset-filter'), e.disabled]));
    if (!filters.length) throw new Error('no input[data-asset-filter] on the Build page side panel');
    const rail = page.locator('nav[aria-label="Use cases"] button');
    const all = await rail.count();
    const lines = []; let bad = '';
    for (const [id, disabled] of filters) {
      if (disabled) { lines.push(`${id}: disabled`); continue; }
      const box = page.locator(`[data-asset-filter="${id}"]`);
      const label = flat(await box.locator('xpath=..').innerText());
      const count = parseInt((label.match(/(\d+)\s*$/) || [])[1] || '0', 10);
      await box.check(); await settle(page, 1200);
      const shown = await rail.count(); const empty = /has (a|an) .* yet/.test(await text(page));
      await box.uncheck(); await settle(page, 800);
      const back = await rail.count();
      lines.push(`${id}: "${label}" shown=${shown} back=${back}`);
      if (shown !== count || back !== all || (count > 0 && empty)) bad += `${id} `;
    }
    return { detail: lines.join('; '), rag: bad ? 'FAIL' : 'PASS', cause: bad ? `filter count disagrees with the rail: ${bad}` : undefined };
  });
  await row(ctx, 'R_REQ-066', 'The main Inspire App script stays at least 100 KB under its 1,300,000-byte budget', async () => {
    const sizes = await page.evaluate(async () => {
      const srcs = [...document.querySelectorAll('script[type=module][src]')].map((s) => s.src);
      return Promise.all(srcs.map(async (u) => { const r = await fetch(u); return [new URL(u).pathname, (await r.arrayBuffer()).byteLength, r.status]; }));
    });
    if (!sizes.length) return { rag: 'AMBER', cause: 'no module script found on the page', detail: 'no script[type=module][src]' };
    const big = sizes.reduce((m, s) => (s[1] > m[1] ? s : m));
    meta.mainBundle = big;
    return { detail: `${big[0]} ${big[1]} bytes (limit 1,200,000 with margin; others: ${sizes.length - 1})`, rag: big[1] < 1200000 ? 'PASS' : 'FAIL', cause: big[1] < 1200000 ? undefined : 'main script above budget minus 100 KB margin' };
  });
}

// Generated App (app_shell/web/src).
async function openApp(ctx) {
  const url = a.app || meta.apps.generated;
  if (!url) throw new Error('no generated App URL: no App tile link on the Build pane and no --app');
  const p = await ctx.context.newPage(); p.setDefaultTimeout(20000);
  const alog = { consoleErrors: [], pageErrors: [], badResponses: [], failedRequests: [], writes: [] };
  const host = new URL(url).host;
  p.on('console', (m) => { if (m.type() === 'error') alog.consoleErrors.push(m.text().slice(0, 300)); });
  p.on('pageerror', (e) => alog.pageErrors.push(e.message.slice(0, 300)));
  p.on('response', (r) => { const u = new URL(r.url()); if (u.host === host && r.status() >= 400) alog.badResponses.push(`${r.status()} ${r.request().method()} ${u.pathname}`); });
  p.on('request', (r) => { if (r.method() !== 'GET' && !/genie|agent|explain/.test(r.url())) alog.writes.push(`${r.method()} ${new URL(r.url()).pathname}`); });
  ctx.alog = alog;
  const resp = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await settle(p, 6000);
  const st = resp ? resp.status() : 0;
  if (st >= 400) throw new Error(`BLOCKED: walk SP cannot open the generated App: HTTP ${st}`);
  return p;
}
async function prep(p) {
  for (let k = 0; k < 4; k++) {
    const skip = p.locator('[data-onb-skip], [data-tour-skip]');
    if (await skip.count()) { await skip.first().click().catch(() => {}); await settle(p, 800); } else break;
  }
}
async function goWork(p) {
  await prep(p);
  await p.locator('[data-mode="screen"]').click(); await settle(p, 3000);
  const w = p.locator('[data-welcome-choice="screen"]');
  if (await w.count()) { await w.first().click(); await settle(p, 3000); }
  await prep(p);
}
const answers = (ap) => ap.locator('[role=log][aria-label="Genie conversation"] .msg--genie');
const LEAK = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\b[0-9a-f]{32}\b|site-packages|\/local_disk0|\/Workspace\/|\/databricks\/|\.ipykernel|\.py\b/i;
const OFF = /Ask Genie is off|is off because|Genie (and\/or Agent )?is off/i;
const REFUSAL = /only help with questions about this use case|not related to this use case|can only help with/i;

async function appRows(ctx, ap) {
  const st = { q: {}, dims: [], workHeaders: [], openCount: null };
  const asked = [];

  // ---- first load and header (REQ-017, REQ-092/506 first load) ----
  await row(ctx, 'R_REQ-017', 'MVP page header: one title, one question, one Ask Genie entry in the top bar, no second Ask form or chip', async () => {
    await prep(ap);
    st.genieAtLoad = await ap.locator('[data-genie-full]').count();
    if (st.genieAtLoad) await ap.locator('[data-mode="screen"]').click().catch(() => {});
    await settle(ap, 1500);
    const header = ap.locator('header.ph');
    if (!(await header.count())) return { rag: 'AMBER', cause: 'no header.ph on the landing section', detail: (await text(ap)).slice(0, 120) };
    const c = { h1: await header.locator('h1').count(), q: await header.locator('.ph-q').count(), form: await header.locator('form.ask').count(),
      chip: await header.getByRole('button', { name: 'Ask Genie' }).count(), top: await ap.locator('header.top [data-mode="genie"]').count() };
    const ok = c.h1 === 1 && c.q === 1 && c.form === 0 && c.chip === 0 && c.top === 1;
    return { detail: JSON.stringify(c), rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : `header counts wrong (want h1=1 .ph-q=1 form.ask=0 Ask-Genie chip=0 top Genie=1): ${JSON.stringify(c)}` };
  }, { page: () => ap });

  // ---- Work (read only): REQ-224 tabs, REQ-289 Clear my queue, REQ-399 Explain in place ----
  await row(ctx, 'R_REQ-224_unchecked', 'Work tabs: Open count, and a "Could not be checked" tab with its own count (never mixed into Open)', async () => {
    await goWork(ap);
    await visible(ap.locator('section[data-work]'), 30000);
    await settle(ap, 3000);
    st.workHeaders = (await ap.locator('section[data-work] table thead th').allInnerTexts()).map((h) => flat(h.replace(/[↑↓]/g, ''))).filter(Boolean);
    const open = await ap.locator('[data-tab="open"] small[data-count]').first().innerText().catch(() => '');
    st.openCount = open ? parseInt(open.replace(/[^\d]/g, ''), 10) : null;
    const tabs = await ap.locator('[role=tablist][aria-label="Records by status"] [role=tab]').evaluateAll((l) => l.map((e) => `${e.getAttribute('data-tab')}:${e.innerText.replace(/\s+/g, ' ').trim()}`));
    const unchecked = tabs.find((t) => t.startsWith('unchecked:'));
    if (!tabs.length) throw new Error('no [role=tab][data-tab] in the Work tab bar');
    if (!unchecked) return { rag: 'AMBER', cause: 'no unchecked tab: the tab shows only when records could not be checked (REQ-224 test has 2); cannot judge', detail: `tabs ${tabs.join(' | ')}; open count ${st.openCount}` };
    const reasons = await (async () => { await ap.locator('[data-tab="unchecked"]').click(); await settle(ap, 3000); return ap.locator('[data-unchecked-why]').allInnerTexts(); })();
    await ap.locator('[data-tab="open"]').click(); await settle(ap, 1500);
    const openWhy = await ap.locator('[data-unchecked-why]').count();
    return { detail: `tabs ${tabs.join(' | ')}; reasons ${reasons.slice(0, 3).map(flat).join(' / ')}; reason column on Open: ${openWhy}`, rag: reasons.length && !openWhy ? 'PASS' : 'FAIL', cause: reasons.length && !openWhy ? undefined : 'unchecked tab has no per-row reason, or Open shows the reason column' };
  }, { page: () => ap });
  await row(ctx, 'R_REQ-289', 'Work list header: visible "Clear my queue" button that confirms first (nothing is written by opening or cancelling it)', async () => {
    const clear = ap.locator('[data-clear-queue]');
    if (!(await clear.count())) return { rag: 'AMBER', cause: 'no [data-clear-queue]: shown only when the person has assigned open records; Reopen/Unmerge on closed rows not checked here', detail: 'button absent' };
    const label = flat(await clear.first().innerText());
    const w0 = ctx.alog.writes.length;
    await clear.first().click(); await settle(ap, 1000);
    const confirm = await ap.locator('[data-clear-confirm]').count();
    await ap.keyboard.press('Escape'); await settle(ap, 800);
    const still = await ap.locator('[data-clear-confirm]').count();
    const wrote = ctx.alog.writes.slice(w0);
    if (still) throw new Error('confirm still open after Escape; stopped without confirming');
    const ok = label === 'Clear my queue' && confirm && !wrote.length;
    return { detail: `label "${label}", confirm shown ${confirm}, writes ${wrote.join(',') || 'none'}; Undo toast + scope of the write not exercised (would write)`, rag: ok ? 'AMBER' : 'FAIL', cause: ok ? 'wording, confirm step and no-write on open are right; the written scope (mine, open only) and Undo toast are only provable by confirming, which is a write' : `wrong label/confirm/writes: ${label}/${confirm}/${wrote}` };
  }, { page: () => ap });
  await row(ctx, 'R_REQ-399', 'Explain on a record answers in place in the Why block and never opens the Genie panel', async () => {
    await ap.locator('section[data-work] table tbody tr').first().click(); await settle(ap, 2500);
    const drawer = ap.locator('dialog.drawer[open]');
    if (!(await drawer.count())) return { rag: 'AMBER', cause: 'row click opened no dialog.drawer', detail: 'no drawer' };
    const btn = drawer.getByRole('region', { name: 'Why it is flagged' }).getByRole('button', { name: 'Explain' });
    if (!(await btn.count())) { await ap.keyboard.press('Escape'); return { rag: 'AMBER', cause: 'first record has no Explain button in the Why it is flagged block', detail: 'no Explain' }; }
    await btn.first().click();
    await drawer.locator('[data-explained]').first().waitFor({ timeout: 120000 });
    await ap.waitForTimeout(1500);
    const panel = await ap.locator('aside[aria-label="Ask Genie"], [data-genie-full]').count();
    const why = flat(await drawer.locator('[data-explained]').first().innerText()).slice(0, 120);
    await ap.keyboard.press('Escape'); await settle(ap, 800);
    return { detail: `genie panels open ${panel}; explained: ${why}`, rag: panel ? 'FAIL' : 'PASS', cause: panel ? 'Explain opened the Genie panel' : undefined };
  }, { page: () => ap, settle: 1500 });

  // dimensions for questions that must name a column (dim = first text-like Work header)
  st.dims = st.workHeaders.filter((h) => h && !/^(#|select|actions?|owner|assigned|status|priority|tier|value|saving|amount|\W)/i.test(h) && !/\bid$|key$/i.test(h)).slice(0, 2);

  // ---- open Genie (REQ-043/044/092/152/233/238/247/259/148) ----
  await row(ctx, 'R_REQ-043', 'Ask Genie opens and is on (never shipped Off): panel, input enabled, no "off" text', async () => {
    await ap.locator('[data-mode="genie"]').click(); await settle(ap, 3000);
    await visible(ap.locator('[data-genie-full], aside[aria-label="Ask Genie"]'));
    const input = ap.getByLabel('Your question');
    await visible(input);
    const panelText = await ap.locator('[data-genie-full], aside[aria-label="Ask Genie"]').first().innerText();
    st.panelText = panelText;
    const off = OFF.test(panelText) || (await input.isDisabled());
    return { detail: `input enabled ${!(await input.isDisabled())}; panel: ${flat(panelText).slice(0, 160)}`, rag: off ? 'FAIL' : 'PASS', cause: off ? `Ask Genie is off: ${flat(panelText).slice(0, 200)}` : undefined };
  }, { page: () => ap });
  const offNow = OFF.test(st.panelText || '');
  await row(ctx, 'R_REQ-044', 'An Ask-Genie-off text never shows a UUID, a Genie id or a Python env path (scan of the whole Genie panel)', async () => {
    const hit = (st.panelText || '').match(LEAK);
    return { detail: `scanned ${flat(st.panelText || '').length} chars of the panel; Genie off=${offNow}`, rag: hit ? 'FAIL' : offNow ? 'PASS' : 'AMBER', cause: hit ? `id/path visible: ${hit[0]}` : offNow ? undefined : 'Genie is on here, so the off reason is not shown: only the scan for ids/paths is proven (the reason wording is covered by the python test)' };
  }, { page: () => ap });
  await row(ctx, 'R_REQ-092', 'Genie panel shows the build step (while building) or how the latest run ended, right under its header; no "Not recorded" line', async () => {
    const line = ap.locator('[data-genie-full] [data-build-status]').first();
    if (!(await line.count())) return { rag: 'AMBER', cause: 'no [data-build-status] in the Genie panel: shown only when the App has a job (freshness has_job); first-load state was genie panel ' + (st.genieAtLoad ? 'open' : 'closed (REQ-506 lands on Work)'), detail: 'absent' };
    const t = flat(await line.innerText());
    const under = await ap.locator('[data-genie-full] .g-h + [data-build-status]').count();
    const ok = /^Latest run|Step \d+ of \d+/.test(t) && under === 1 && !/Not recorded/.test(t);
    return { detail: `"${t.slice(0, 100)}" right under header=${under}; Genie at first load: ${st.genieAtLoad ? 'open' : 'closed'}`, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : 'build/run line missing its words, not under the header, or says Not recorded' };
  }, { page: () => ap });

  // ---- questions: each asked once; rows below judge the same answer ----
  const ask = async (key, q, extra) => {
    const r = await row(ctx, `A_${key}`, `Ask Genie: ${q}`, async () => {
      const before = await answers(ap).count();
      await ap.getByLabel('Your question').fill(q); await ap.getByRole('button', { name: 'Send', exact: true }).click();
      let done = false;
      for (let k = 0; k < 60 && !done; k++) {
        await ap.waitForTimeout(3000);
        done = (await answers(ap).count()) > before && !(await answers(ap).last().locator('.g-step').count());
      }
      if (!done) throw new Error('Genie did not finish within 3 minutes');
      await ap.waitForTimeout(4000);
      const m = answers(ap).last();
      const o = { q, text: await m.innerText().catch(() => ''), tables: await m.locator('table').count(), tableRows: await m.locator('.msg-t table tbody tr').count(),
        foot: flat(await m.locator('.g-foot').allInnerTexts().then((x) => x.join(' '))), offers: await m.locator('[data-offers] [data-offer]').count(),
        offerButtons: await m.locator('[data-offer] button').allInnerTexts(), guide: await m.locator('[data-guide-start], [data-guide-open]').count(),
        rating: await m.locator('[data-rating]').count(), err: await m.locator('.g-err, [data-calm]').count(), viewUndo: await ap.locator('[data-view-undo]').count(),
        headers: (await m.locator('table th').allInnerTexts()).map((h) => flat(h.replace(/[↑↓]/g, ''))), ...(extra ? await extra(m) : {}) };
      st.q[key] = o; asked.push(key);
      appendFileSync(`${out}/genie_${key}.txt`, `${viewportTag(ctx)}\n${o.text}\nBUTTONS: ${o.offerButtons.join(' | ')}\n`);
      return { detail: `${o.text.split(/\s+/).length} words, tables ${o.tables}: ${flat(o.text).slice(0, 100)}`, rag: o.err ? 'AMBER' : 'PASS', cause: o.err ? 'Genie answered with an error note (see text)' : undefined };
    }, { page: () => ap, settle: 3000 });
    return r;
  };
  const viewportTag = (c) => `== ${c.viewport}/${c.theme}`;
  await ask('count', 'How many records need attention?');
  await ask('table', 'List the top 5 records by value as a table', async (m) => ({
    geometry: await ap.evaluate(() => { const i = document.querySelector('[aria-label="Your question"]'); const log = [...document.querySelectorAll('[role=log] .msg--genie')].pop(); const tt = log && log.querySelector('.msg-t');
      const b = (e) => (e ? (({ x, width }) => ({ x, width, right: x + width }))(e.getBoundingClientRect()) : null);
      return { vw: window.innerWidth, input: b(i), answer: b(log), card: tt ? { client: tt.clientWidth, scroll: tt.scrollWidth, over: getComputedStyle(tt).overflowX } : null, pageScroll: document.documentElement.scrollWidth,
        notices: document.querySelectorAll('[data-genie-full] [data-notices], aside[aria-label="Ask Genie"] [data-notices]').length, notes: document.querySelectorAll('.g-note').length }; }) }));
  await ask('fix', 'Fix this');
  await ask('off', 'What is the capital of China?');
  if (st.dims[0]) await ask('top5', `Which 5 ${st.dims[0]} values appear most often?`);
  if (st.dims[1]) await ask('split', `How many records are there by ${st.dims[1]}?`);
  await ask('view', st.dims[0] ? `Which ${st.dims[0]} has the most records? Filter the page to it.` : 'Which value has the most records? Filter the page to it.');
  const Q = st.q;
  const need = (k) => { if (!Q[k]) throw new Error(`question ${k} was not answered (see A_${k} row)`); return Q[k]; };
  const J = (id, title, fn, o) => row(ctx, id, title, fn, { page: () => ap, ...(o || {}) });

  await J('R_REQ-028', 'In-App Genie answers are short and a listed-records answer is a table of at most 6 rows with a foot naming how many', async () => {
    const c = need('count'), t = need('table');
    const words = c.text.split(/\s+/).length;
    const ok = t.tables > 0 && t.tableRows <= 6 && words <= 250;
    return { detail: `count answer ${words} words; table answer: tables ${t.tables}, rows ${t.tableRows}, foot "${t.foot}"`, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : `table=${t.tables} rows=${t.tableRows} words=${words}` };
  });
  await J('R_REQ-029', 'A "fix this" ask offers option buttons (Mark done, Not an issue, Snooze, Assign, Open record) and nothing is written', async () => {
    const f = need('fix');
    const want = ['Mark done', 'Not an issue', 'Snooze', 'Assign', 'Open record'];
    const have = want.filter((w) => f.offerButtons.some((b) => flat(b) === w));
    if (f.offers && have.length === want.length) return { detail: `offers on ${f.offers} record(s): ${have.join(' | ')}; no button clicked`, rag: ctx.alog.writes.length ? 'FAIL' : 'PASS' };
    if (f.guide) return { rag: 'AMBER', cause: 'guided answer (Start/Open) instead of record option buttons', detail: `guide controls ${f.guide}; text: ${flat(f.text).slice(0, 100)}` };
    return { rag: 'AMBER', cause: 'no record offers: model/page dependent (needs an open record the agent can name)', detail: `offers ${f.offers}; buttons ${f.offerButtons.join(' | ')}; text: ${flat(f.text).slice(0, 100)}` };
  });
  await J('R_REQ-030', 'Genie controls the page: a "filter the page" ask applies a view change with an Undo', async () => {
    const v = need('view');
    const ok = v.viewUndo > 0;
    if (ok) await ap.locator('[data-view-undo="ready"]').getByRole('button', { name: 'Undo' }).first().click().catch(() => {});
    return { detail: `view-undo controls ${v.viewUndo}; ${flat(v.text).slice(0, 100)}`, rag: ok ? 'PASS' : 'AMBER', cause: ok ? undefined : 'no [data-view-undo]: the model may have answered without changing the view (model dependent); judge A_view shot' };
  });
  for (const [n, re, what] of [[148, /Invalid export proto|must be sorted/i, 'Genie Agent build error "Invalid export proto ... sorted"'],
    [233, /no longer passes its checks/i, '"Genie Agent no longer passes its checks"'], [238, /outside this use case|implement_scope__/i, '"uses table ..._implement_scope__vN outside this use case"'],
    [247, /not one of the Genie Agent'?s tables|join spec/i, '"join spec joins a base table not in the Genie Agent"'], [259, /TABLE_OR_VIEW_NOT_FOUND|implement_scope__/i, 'TABLE_OR_VIEW_NOT_FOUND on the versioned view']]) {
    await J(`R_REQ-${n}`, `Ask Genie works and shows no ${what}`, async () => {
      const t = [st.panelText, ...asked.map((k) => Q[k].text)].join('\n');
      const hit = t.match(re);
      const worked = asked.some((k) => ['count', 'table', 'top5', 'split'].includes(k) && !Q[k].err && Q[k].text.trim().length > 20 && !REFUSAL.test(Q[k].text));
      return { detail: `scanned panel + ${asked.length} answers; a real answer arrived: ${worked}`, rag: hit ? 'FAIL' : worked ? 'PASS' : 'AMBER', cause: hit ? `visible text: ${hit[0]}` : worked ? undefined : 'no in-scope question got an answer' };
    });
  }
  await J('R_REQ-152', 'App answers Ask with or without a Genie Agent space; "Open in Genie Agent" shows only with a real link', async () => {
    const links = await ap.locator('a').filter({ hasText: /Open in Genie Agent/ }).evaluateAll((l) => l.map((e) => e.getAttribute('href') || ''));
    const bad = links.filter((h) => !/^https?:\/\//.test(h));
    const worked = Q.count && !Q.count.err && Q.count.text.trim().length > 20;
    return { detail: `links ${JSON.stringify(links.map((h) => h.slice(0, 50)))}; answered ${!!worked}`, rag: bad.length || !worked ? 'FAIL' : 'PASS', cause: bad.length ? 'Open in Genie Agent link without a URL' : worked ? undefined : 'no answer to the count question' };
  });
  await J('R_REQ-190', 'A live in-scope question reaches an answer, not the "unrelated" refusal', async () => {
    const q = Q.top5 || Q.count;
    if (!q) throw new Error('no in-scope question answered');
    const refused = REFUSAL.test(q.text);
    return { detail: `${flat(q.q)} -> ${flat(q.text).slice(0, 120)}`, rag: refused ? 'FAIL' : 'PASS', cause: refused ? 'in-scope question refused as unrelated' : undefined };
  });
  await J('R_REQ-201', 'A Genie answer note never leaks internal reasoning or SQL (e.g. "counted N for every row of every run", rnk, where x =)', async () => {
    const t = asked.map((k) => Q[k].text).join('\n');
    const hit = t.match(/every row of every run|\brnk\b|_inspire_\w*|\bis_current\b|\bwhere [a-z_]+ ?= ?|\bselect .* from\b/i);
    return { detail: `scanned ${asked.length} answers`, rag: hit ? 'FAIL' : 'PASS', cause: hit ? `leak: ${hit[0]}` : undefined };
  });
  await J('R_REQ-212', 'Answer note is plain (no "for every row of every run") and an off-scope question gets a short refusal with no rating', async () => {
    const o = need('off');
    const note = asked.map((k) => Q[k].text).join('\n').match(/for every row of every run/i);
    const ref = REFUSAL.test(o.text);
    return { detail: `off-scope answer: ${flat(o.text).slice(0, 140)}; rating buttons ${o.rating}`, rag: note || (ref && o.rating) ? 'FAIL' : ref ? 'PASS' : 'AMBER', cause: note ? 'confusing note present' : ref ? (o.rating ? 'refusal offers a rating' : undefined) : 'off-scope question was not refused with the known wording (model/copy dependent; terse refusal copy is not asserted by the test): judge A_off' };
  });
  await J('R_REQ-219', 'A question that names a column splits by that column, not by another', async () => {
    if (!st.dims[1]) return { rag: 'AMBER', cause: 'Work list has fewer than two plain text columns to ask by', detail: `headers: ${st.workHeaders.join(' | ')}` };
    const s = need('split');
    const named = (x) => new RegExp(x.replace(/[^\w ]/g, '').split(/\s+/).join('.{0,3}'), 'i');
    const inAns = named(st.dims[1]).test(s.text) || s.headers.some((h) => named(st.dims[1]).test(h));
    const other = named(st.dims[0]).test(s.headers.join(' '));
    return { detail: `asked by "${st.dims[1]}"; headers ${s.headers.join(' | ')}; names it ${inAns}; splits by the other column ${other}`, rag: inAns && !other ? 'PASS' : other && !inAns ? 'FAIL' : 'AMBER', cause: inAns && !other ? undefined : other && !inAns ? `split by "${st.dims[0]}" instead of "${st.dims[1]}"` : 'answer does not name the asked column (shape judged only): see genie_split.txt' };
  });
  await J('R_REQ-224', 'Genie count agrees with the Work Open count for the same records', async () => {
    const c = need('count');
    const nums = (c.text.match(/\d[\d,]*/g) || []).map((n) => parseInt(n.replace(/,/g, ''), 10));
    if (st.openCount === null) return { rag: 'AMBER', cause: 'no Open count badge on the Work tab', detail: `answer numbers ${nums}` };
    const ok = nums.includes(st.openCount);
    return { detail: `Work Open ${st.openCount}; Genie answer numbers ${nums.join(',') || 'none'}: ${flat(c.text).slice(0, 100)}`, rag: ok ? 'PASS' : 'AMBER', cause: ok ? undefined : '"need attention" may be a different set than Open: not proven equal, judge shot (the column-filter scoping part of REQ-224 is not exercised here)' };
  });
  await J('R_REQ-399_thread', 'The Genie conversation holds no echo of the in-place Explain', async () => {
    const t = await ap.locator('[role=log][aria-label="Genie conversation"]').innerText();
    return { detail: `thread ${flat(t).length} chars`, rag: /Explain “/.test(t) ? 'FAIL' : 'PASS', cause: /Explain “/.test(t) ? 'Explain question echoed into the Genie thread' : undefined };
  });
  await J('R_REQ-535', 'Ask Genie layout: answer column and input <= 780 px on one centre line (desktop), no sideways page scroll, wide table scrolls in its card, one info chip, no "Not recorded" run line', async () => {
    const g = need('table').geometry;
    const desk = ctx.viewport === 'desktop';
    const probs = [];
    if (g.input && desk) {
      if (g.input.width > 781) probs.push(`input ${Math.round(g.input.width)}px`);
      if (Math.abs(g.input.x - (g.vw - g.input.right)) > 8) probs.push('input off centre');
      if (g.answer && (g.answer.width > 781 || Math.abs(g.answer.x - g.input.x) > 8)) probs.push(`answer column ${Math.round(g.answer.width)}px at ${Math.round(g.answer.x)} vs input ${Math.round(g.input.x)}`);
    }
    if (g.pageScroll > g.vw + 1) probs.push(`page scrolls sideways ${g.pageScroll}>${g.vw}`);
    if (g.card && g.card.scroll > g.card.client && !['auto', 'scroll'].includes(g.card.over)) probs.push('wide table card does not scroll');
    if (g.notices > 1 || g.notes) probs.push(`notices ${g.notices} g-note ${g.notes}`);
    if (/Latest run[^\n]*Not recorded/.test(await ap.locator('[data-genie-full], aside[aria-label="Ask Genie"]').first().innerText())) probs.push('Not recorded run line shown');
    return { detail: JSON.stringify(g), rag: probs.length ? 'FAIL' : 'PASS', cause: probs.join('; ') || undefined };
  });
  await J('R_REQ-535_stepper', 'Guided answer is a stepper (Start/Open controls) for a "fix this" ask', async () => {
    const f = need('fix');
    return { detail: `guide controls ${f.guide}; offers ${f.offers}`, rag: f.guide ? 'PASS' : 'AMBER', cause: f.guide ? undefined : 'no [data-guide-start]/[data-guide-open]: the answer was record offers or plain text (model/page dependent); the step wording (Look, What you ...) is not asserted' };
  });
}

const reasons = {
  79: 'Inspire tags (dbx_inspire_*) on job runs and DBUs in logfood are not in either UI: needs databricks jobs get-run (tags) / logfood, not a browser walk',
  118: 'build-time: a key measure with zero rows is swapped/dropped in the Build pipeline (python); needs a new MVP build, which this read-only walk does not start',
  133: 'build-time: a 300-character question is cut to 240 chars at the last Genie round; needs a new build with such a question (not startable read-only)',
  143: 'needs a running build to show the Build progress drawer floating over the page; no build is started by this walk',
  187: 'build-time: zero-alert (k=0) run publishes the plain line; needs a k=0 build, not observable on an arbitrary App',
  215: 'needs the chart window and Genie answer for a "last 30 days" question on an as-of-old data set: App/data specific, not comparable generically',
  230: 'python unit text-rewrite of status words in build messages; not user-visible in the generated App',
  269: 'needs a dated Ask on a forecast App and its source count (1,000-record First read): data specific, no source access from the browser',
  322: 'Build wizard step 1 (App with Genie Agent fixed card) lives in the Build MVP wizard flow, not walked in this read-only slice (wizard builder owns it)',
  326: 'build-time: busy Genie round retried without using a build round; needs a transient failure during a build',
  329: 'build-time: many-value Grouping keeps its column; needs a build with a grouping to compare to the run',
  331: 'build-time: repair round keeps the chosen Grouping; needs a failing build',
  614: 'Inspire release tooling keeps no dry-run folders on the build host; not visible in any UI',
  618: 'Report-an-issue dialog collects job-log errors (ANSI-free stack, step and error class): needs a failed build to carry diagnostics',
};

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  try {
    await toBuild(ctx);
    await inspireRows(ctx);
    let ap;
    try { ap = await openApp(ctx); } catch (e) { res.rows.push({ id: 'BLOCKED_app', rag: 'FAIL', error: e.message, viewport, theme }); save(); note(e.message); }
    if (ap) await appRows(ctx, ap);
    ctx.alog = null;
    for (const [n, why] of Object.entries(reasons)) await amber(ctx, n, `REQ-${n}: not provable in a read-only browser walk`, why, ap ? { page: () => ap } : undefined);
  } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
