// REQ-597 (generated App has warehouse + model access) and REQ-598 (App users read data through the App; unblocks REQ-AUD-06).
// Walks ONE generated App (--url), read-only: opens pages, asks Genie / the agent questions, drafts one message. Never saves, rebuilds, uninstalls, merges.
// Usage: --out DIR --url <generated App url> [--matrix 0|1]
//   Rows (desktop light first): A01 open, A02_nn every nav page/tab (+ its network calls and whether it shows rows or an error/empty text),
//   A10 Ask Genie "Which franchises are underperforming?" (answer up to 3 min), A11_* every other model-calling feature, A20_* data through the App.
//   --matrix 1 repeats A01 + A02 (+ A20 landing) on desktop dark, phone light, phone dark. Model rows (A10/A11) run on desktop light only.
// Every call of the App host under /api/ is recorded per row (method, path, status, first 300 chars of the body). Nothing is filtered out.
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';

const a = args();
const out = a.out;
const url = String(a.url || '').replace(/\/$/, '');
if (!url) throw new Error('--url <generated App url> is required');
const host = new URL(url).host;
const res = results(out, { walk: 'buildlife-app', generatedApp: url });
const browser = await launch();
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
const CELLS = [['desktop', 'light'], ...(a.matrix === '1' || a.matrix === true ? [['desktop', 'dark'], ['phone', 'light'], ['phone', 'dark']] : [])];
const body = (page) => page.locator('body').innerText().catch(() => '');
const flat = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const meta = { appInfo: null, pages: [] };
const save = () => { res.meta = meta; res.save(); };

// Per-context recorder of the generated App's own calls (the walklib log only watches the Inspire host).
function recorder(page) {
  const rec = { calls: [], pending: [] };
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (u.host !== host || !/\/api\//.test(u.pathname)) return;
    const c = { method: r.request().method(), path: u.pathname.replace(/^.*\/api\//, 'api/'), status: r.status(), body: '' };
    rec.calls.push(c);
    rec.pending.push(r.text().then((t) => {
      c.body = t.slice(0, 300);
      if (c.path === 'api/app' && c.status === 200) { try { meta.appInfo = JSON.parse(t); } catch { /* keep the 300 chars */ } }
    }).catch((e) => { c.body = `(no body: ${String(e.message).slice(0, 80)})`; }));
  });
  page.on('requestfailed', (r) => {
    const u = new URL(r.url());
    // r.method(), not r.request().method(): 'requestfailed' passes a Request (walklib.mjs)
    if (u.host === host) rec.calls.push({ method: r.method(), path: u.pathname.replace(/^.*\/api\//, 'api/'), status: 0, body: `requestfailed ${r.failure()?.errorText}` });
  });
  return rec;
}
// Same call repeated (the agent/turn poll) is one entry with a count; the last body wins; every distinct status stays.
const calls = (list) => {
  const m = new Map();
  for (const c of list) { const k = `${c.method} ${c.path.split('?')[0]} ${c.status}`; const e = m.get(k); if (e) { e.count++; e.body = c.body; } else m.set(k, { ...c, count: 1 }); }
  return [...m.values()];
};

async function openCell(vp, theme) {
  const ctx = await openContext(browser, { viewport: vp, theme });
  ctx.rec = recorder(ctx.page);
  return ctx;
}

// One row: fn may return { rag, detail, ... }. The row owns the errors and 4xx/5xx of the App host since it started.
async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme, rec } = ctx;
  const m = mark(log); const c0 = rec.calls.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  await Promise.all(rec.pending.splice(0));
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  const s = since(log, m);
  r.consoleErrors = s.consoleErrors; r.pageErrors = s.pageErrors;
  const mine = rec.calls.slice(c0);
  r.calls = calls(mine).map((c) => ({ method: c.method, path: c.path.slice(0, 120), status: c.status, count: c.count, body: c.body }));
  r.badResponses = mine.filter((c) => c.status >= 400 || c.status === 0).map((c) => `${c.status} ${c.method} ${c.path.slice(0, 120)} :: ${c.body}`);
  r.url = page.url().replace(url, '<app>').slice(0, 160);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.rag === 'FAIL' && !r.cause) r.cause = r.error ? 'harness-or-product: see error/shot' : 'console error or 4xx/5xx from the App in this row (see badResponses, not filtered)';
  res.rows.push(r); save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.length} con=${r.consoleErrors.length}`);
  return r;
}

// What a page shows: data rows, KPI numbers, or error / empty / waiting text.
async function pageState(page) {
  return page.evaluate(() => {
    const vis = (e) => e.offsetParent !== null;
    const t = (sel) => [...document.querySelectorAll(sel)].filter(vis).map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200));
    const main = document.querySelector('main') || document.body;
    return {
      rows: [...main.querySelectorAll('table tbody tr')].filter(vis).length,
      kpis: [...main.querySelectorAll('.kpi, [data-kpi]')].filter(vis).length,
      charts: [...main.querySelectorAll('canvas, svg.chart, .echarts')].filter(vis).length,
      errors: t('.tile-err, [role=alert], [data-page-failure], .g-err'),
      empty: t('[data-zero-state], [data-empty-breakdown], .empty-t'),
      waiting: /waiting for access to its data/i.test(main.innerText),
      text: (main.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 300),
    };
  });
}
const verdict = (s) => {
  if (s.waiting) return { rag: 'FAIL', cause: 'page says the App is waiting for access to its data (REQ-598)' };
  if (s.errors.length) return { rag: 'FAIL', cause: `error text on the page: ${s.errors[0].slice(0, 160)}` };
  if (!s.rows && !s.kpis && !s.charts) return { rag: 'AMBER', cause: `no data rows, KPIs or charts; empty text: ${s.empty[0] || '(none)'}` };
  return {};
};
const stateText = (s) => `rows=${s.rows} kpis=${s.kpis} charts=${s.charts} errors=${JSON.stringify(s.errors)} empty=${JSON.stringify(s.empty)} waiting=${s.waiting} text="${s.text.slice(0, 120)}"`;

// Open the App as the walk SP (bearer on the context, like cujc_setup31 --phase app).
async function openApp(ctx) {
  const resp = await ctx.page.goto(url + '/' + String(a.hash || ''), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await ctx.page.locator('[data-ready]').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
  await settle(ctx.page, 4000);
  return resp;
}
const avatar = (page) => page.locator('[data-avatar-menu] button.av-b');
const SKIP_MENU = /^switch to|take the tour/i;
async function menuItems(page) {
  if (!(await page.locator('.av-menu').count())) await avatar(page).click();
  await page.locator('.av-menu').waitFor({ timeout: 8000 });
  return (await page.locator('.av-menu [role=menuitem]').allInnerTexts()).map((t) => flat(t, 60)).filter((t) => t && !SKIP_MENU.test(t));
}
async function goMenu(page, label) {
  if (!(await page.locator('.av-menu').count())) await avatar(page).click();
  const lead = label.replace(/\s+\d+$/, ''); // the Runs entry carries a count badge
  await page.locator('.av-menu [role=menuitem]').filter({ hasText: lead }).first().click();
  await settle(page, 3000);
}

// Genie panel: the exact controls of Genie.jsx (data-mode=genie, aside[aria-label="Ask Genie"], input aria-label "Your question", Send, .msg--genie).
const PANEL = 'aside[aria-label="Ask Genie"]';
async function openGenie(page) {
  if (!(await page.locator(PANEL).count())) { await page.locator('[data-mode=genie]').click(); await settle(page, 3000); }
  await page.locator(PANEL).waitFor({ state: 'visible', timeout: 20000 });
}
async function asked(page, question, maxMs = 180000) {
  const box = page.locator(`${PANEL} input[aria-label="Your question"]`);
  const placeholder = await box.getAttribute('placeholder').catch(() => '');
  if (await box.isDisabled().catch(() => true)) throw new Error(`Ask Genie input is disabled: "${placeholder}" panel text: ${flat(await page.locator(PANEL).innerText().catch(() => ''), 300)}`);
  const before = await page.locator(`${PANEL} .msg--genie`).count();
  await box.fill(question);
  await page.locator(`${PANEL} button[aria-label="Send"]`).click();
  const t0 = Date.now();
  let last;
  for (;;) {
    await page.waitForTimeout(3000);
    const msgs = page.locator(`${PANEL} .msg--genie`);
    const n = await msgs.count();
    if (n > before) {
      last = msgs.nth(n - 1);
      if (!(await last.locator('.g-step').count())) break; // not "running" any more: done or failed
    }
    if (Date.now() - t0 > maxMs) return { timedOut: true, seconds: Math.round((Date.now() - t0) / 1000), text: n > before ? flat(await last.innerText(), 600) : '(no answer message appeared)' };
  }
  await page.waitForTimeout(1500);
  const failed = (await last.locator('.g-err, [data-calm], [data-result-error]').count()) > 0;
  const errText = failed ? flat(await last.locator('.g-err, [data-calm], [data-result-error]').first().innerText(), 400) : '';
  const text = flat(await last.innerText(), 600);
  appendFileSync(`${out}/genie_answers.txt`, `\n=== ${question}\n${await last.innerText()}\n`);
  return { timedOut: false, seconds: Math.round((Date.now() - t0) / 1000), failed, errText, text, tables: await last.locator('table').count() };
}
const answerRow = (g) => ({
  answer: g.text, errorText: g.errText || undefined, answerSeconds: g.seconds,
  detail: g.timedOut ? `no answer after ${g.seconds}s: ${g.text}` : g.failed ? `error answer after ${g.seconds}s: ${g.errText}` : `answer in ${g.seconds}s (${g.tables} tables): ${g.text.slice(0, 200)}`,
  rag: g.timedOut || g.failed || !g.text ? 'FAIL' : 'PASS',
  cause: g.timedOut ? 'no answer within 3 minutes' : g.failed || !g.text ? `the App answered an error: ${g.errText || '(empty answer)'}` : undefined,
});

for (const [vp, theme] of CELLS) {
  const first = vp === 'desktop' && theme === 'light';
  const ctx = await openCell(vp, theme);
  const { page } = ctx;
  try {
    // A01 open the App
    await row(ctx, 'A01_open', `Open the generated App ${url}`, async () => {
      const r = await openApp(ctx);
      const title = await page.locator('.mark-t b').first().innerText().catch(() => '');
      const head = flat(await page.locator('header.top').first().innerText().catch(() => ''), 200);
      const status = r?.status();
      return { status, docTitle: await page.title(), appTitle: title, header: head, detail: `HTTP ${status} title="${title}" header="${head}"`, rag: status && status < 400 && title ? 'PASS' : 'FAIL' };
    });

    // A02 every nav page: the landing (Work), every avatar-menu section, every switcher entry, every main tab of the landing.
    const names = [];
    try { names.push(...await menuItems(page)); await page.keyboard.press('Escape'); } catch (e) { note(`menu discovery failed: ${e.message.slice(0, 120)}`); }
    const tabs = (await page.locator('main [role=tab]').allInnerTexts().catch(() => [])).map((t) => flat(t, 40)).filter(Boolean);
    let siblings = [];
    if (await page.locator('[data-switcher]').count()) {
      await page.locator('[data-switcher]').click().catch(() => {}); await page.waitForTimeout(1200);
      siblings = (await page.locator('[data-case]').allInnerTexts().catch(() => [])).map((t) => flat(t, 80)).filter(Boolean);
      meta.otherApps = await page.locator('[data-sibling]').count();
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    }
    note(`${vp}/${theme} nav menu=${JSON.stringify(names)} tabs=${JSON.stringify(tabs)} siblings=${JSON.stringify(siblings)}`);
    if (first) { meta.nav = { menu: names, tabs, useCases: siblings, otherApps: await page.locator('[data-sibling]').evaluateAll((l) => l.map((e) => e.getAttribute('href'))).catch(() => []) }; save(); }
    const pages = [{ label: 'Work (landing)', go: async () => { await openApp(ctx); } },
      ...names.map((n) => ({ label: n, go: async () => { await goMenu(page, n); } })),
      ...tabs.map((t) => ({ label: `tab ${t}`, go: async () => { await openApp(ctx); await page.getByRole('tab', { name: t, exact: true }).first().click(); await settle(page, 2500); } })),
      ...siblings.map((s) => ({ label: `use case ${s.slice(0, 50)}`, go: async () => { await openApp(ctx); await page.locator('[data-switcher]').click(); await page.waitForTimeout(1200); await page.locator('[data-case]').filter({ hasText: s.slice(0, 40) }).first().click(); await settle(page, 4000); } }))];
    let n = 0;
    for (const p of pages) {
      n += 1;
      await row(ctx, `A02_${String(n).padStart(2, '0')}`, `Nav page "${p.label}"`, async () => {
        await p.go();
        const s = await pageState(page);
        writeFileSync(`${out}/page_${vp}_${theme}_${n}.txt`, await body(page));
        meta.pages.push({ vp, theme, n, label: p.label, rows: s.rows, kpis: s.kpis });
        return { pageLabel: p.label, state: s, detail: stateText(s), ...verdict(s) };
      });
    }

    // A20 data through the App (REQ-598): which identity serves the data, and the data pages show rows.
    await row(ctx, 'A20_auth', 'Identity mode of this App (api/app auth) and what the pages say about it', async () => {
      await openApp(ctx);
      const info = meta.appInfo || {};
      const mode = info.auth === 'user' ? 'per-user (each viewer reads as themselves)' : info.auth === 'sp' ? 'service principal (the App reads for everyone)' : `unknown (auth=${JSON.stringify(info.auth)})`;
      if (!first) return { detail: `auth=${info.auth} ${mode}`, auth: info.auth, rag: info.auth ? 'PASS' : 'AMBER' };
      let said = '';
      try { await goMenu(page, 'Settings'); said = flat((await body(page)).split('\n').filter((l) => /sign.?in|as themselves|as you|as the App|service principal|per.?user|sensitive|who can see|access/i.test(l)).join(' / '), 500); } catch (e) { said = `(Settings not opened: ${e.message.slice(0, 80)})`; }
      return { auth: info.auth, inside: info.inside, user: info.user, isOwner: info.is_owner, detail: `auth=${info.auth} => ${mode}; Settings text about access: ${said}`, settingsAccessText: said, rag: info.auth ? 'PASS' : 'AMBER' };
    });
    const dataPages = [{ label: 'Work (landing)', go: async () => { await openApp(ctx); } }, ...names.filter((x) => /dashboard|plan|perform|impact|kpi|record|work/i.test(x)).map((x) => ({ label: x, go: async () => { await goMenu(page, x); } }))];
    let d = 0;
    for (const p of dataPages) {
      if (!first && d >= 1) break; // matrix cells: landing only
      d += 1;
      await row(ctx, `A20_data_${String(d).padStart(2, '0')}`, `Data through the App: "${p.label}" loads rows (auth=${meta.appInfo?.auth})`, async () => {
        await p.go();
        const s = await pageState(page);
        const data = ctx.rec.calls.filter((c) => /api\/(page|records|overview|summary|my_work|trends|filters|impact|plans|runs|alerts|settings|money|value)/.test(c.path)).map((c) => `${c.method} ${c.path.slice(0, 50)} ${c.status}`);
        return { auth: meta.appInfo?.auth, state: s, detail: `identity=${meta.appInfo?.auth === 'user' ? 'viewer token' : meta.appInfo?.auth === 'sp' ? 'App SP' : '?'} ${stateText(s)} dataCalls=${[...new Set(data)].slice(0, 8).join(', ')}`, ...verdict(s) };
      });
    }

    if (!first) continue;

    // A10 Ask Genie (side panel). First open the page the question is about (the landing), then the Genie mode button.
    await row(ctx, 'A10_open', 'Ask Genie opens (Genie mode button); mode and model status', async () => {
      await openApp(ctx);
      await openGenie(page);
      const status = ctx.rec.calls.filter((c) => /agent\/status|genie/.test(c.path)).map((c) => `${c.method} ${c.path} ${c.status} ${c.body}`);
      const panel = flat(await page.locator(PANEL).innerText(), 400);
      appendFileSync(`${out}/controls.txt`, `\nGENIE PANEL: ${panel}\nMODE-CALLS: ${status.join(' | ')}\n`);
      return { detail: `panel: ${panel.slice(0, 200)} | ${status.join(' | ').slice(0, 300)}`, rag: /Ask Genie is off|Pick a use case first/i.test(panel) ? 'FAIL' : 'PASS', cause: /Ask Genie is off|Pick a use case first/i.test(panel) ? `Ask Genie is not available: ${panel.slice(0, 150)}` : undefined };
    });
    await row(ctx, 'A10_ask', 'Ask Genie: "Which franchises are underperforming?" (answer within 3 min, non-error)', async () => answerRow(await asked(page, 'Which franchises are underperforming?')), { settle: 2000 });

    // A11 every other feature that calls the model.
    // (1) Ask Genie about a tile/record (AskGenie.jsx popover): agent/ask with an "about" scope.
    await row(ctx, 'A11_ask_about', 'Model feature: "Ask Genie" button on a tile/section (popover question)', async () => {
      await openApp(ctx);
      if (await page.locator(PANEL).count()) await page.locator(`${PANEL} button[aria-label="Close Ask Genie"]`).click().catch(() => {});
      const btn = page.locator('button.ask-genie').first();
      if (!(await btn.count())) return { rag: 'AMBER', cause: 'no Ask Genie button on the landing page', detail: 'no button.ask-genie on the landing page' };
      await btn.click(); await page.waitForTimeout(1200);
      const input = page.locator('[role=dialog] input[aria-label^="Your question about"], .ask-box input').first();
      await input.fill('What stands out here?');
      await page.locator('.ask-box button[type=submit]').first().click();
      await openGenie(page).catch(() => {});
      for (let i = 0; i < 60; i++) { await page.waitForTimeout(3000); if (await page.locator(`${PANEL} .msg--genie`).count() && !(await page.locator(`${PANEL} .msg--genie .g-step`).count())) break; }
      const msgs = page.locator(`${PANEL} .msg--genie`); const k = await msgs.count();
      if (!k) return { rag: 'FAIL', cause: 'no answer message after 3 min', detail: 'no answer message' };
      const last = msgs.nth(k - 1);
      const failed = (await last.locator('.g-err, [data-calm], [data-result-error]').count()) > 0;
      const text = flat(await last.innerText(), 600);
      return { answer: text, detail: `${failed ? 'ERROR ' : ''}${text.slice(0, 250)}`, rag: failed || !text ? 'FAIL' : 'PASS', cause: failed ? `error answer: ${text.slice(0, 200)}` : undefined };
    }, { settle: 2000 });
    // (2) Explain on a KPI/tile (genie/explain).
    await row(ctx, 'A11_explain', 'Model feature: Explain button on a tile (genie/explain)', async () => {
      await openApp(ctx);
      const pagesToTry = ['', ...names.filter((x) => /dashboard|perform|impact/i.test(x))];
      for (const x of pagesToTry) {
        if (x) await goMenu(page, x);
        const b = page.locator('button.explain-btn:not([disabled])').first();
        if (await b.count()) {
          await b.click();
          const t0 = Date.now();
          for (let i = 0; i < 60; i++) { await page.waitForTimeout(3000); if (ctx.rec.calls.some((c) => /genie\/(explain|message)/.test(c.path) && c.status === 200 && /"state":\s*"done"|"answer"|"text"/.test(c.body))) break; }
          await page.waitForTimeout(2000);
          const ex = ctx.rec.calls.filter((c) => /genie\/(explain|message)|agent\//.test(c.path)).map((c) => `${c.method} ${c.path} ${c.status}`);
          return { detail: `Explain on "${x || 'landing'}" ${Math.round((Date.now() - t0) / 1000)}s calls: ${[...new Set(ex)].join(', ')}; page text after: ${flat(await body(page), 200)}`, rag: ex.length ? 'PASS' : 'FAIL', cause: ex.length ? undefined : 'Explain click made no genie/explain call' };
        }
      }
      return { rag: 'AMBER', cause: 'no enabled Explain button on the landing, Dashboard, Performance or Impact pages', detail: 'no button.explain-btn found' };
    }, { settle: 2000 });
    // (3) Draft a message (records/draft): select the first record, More > Draft message.
    await row(ctx, 'A11_draft', 'Model feature: Draft message for one selected record (records/draft)', async () => {
      await openApp(ctx);
      const pick = page.locator('input[type=checkbox][aria-label^="Select "]:not([aria-label^="Select every"]):not([disabled])').first();
      if (!(await pick.count())) return { rag: 'AMBER', cause: 'no selectable record on the landing page', detail: 'no row checkbox' };
      await pick.check(); await page.waitForTimeout(800);
      await page.locator('.bulk [data-act=more]').first().click(); await page.waitForTimeout(500);
      await page.getByRole('menuitem', { name: 'Draft message' }).first().click();
      const dlg = page.locator('dialog[data-draft]');
      await dlg.waitFor({ state: 'visible', timeout: 15000 });
      for (let i = 0; i < 40; i++) { await page.waitForTimeout(3000); if (!(await dlg.locator('[data-draft-busy]').count())) break; }
      const err = (await dlg.locator('[data-draft-error]').count()) ? flat(await dlg.locator('[data-draft-error]').innerText(), 300) : '';
      const note = (await dlg.locator('[data-draft-note]').count()) ? flat(await dlg.locator('[data-draft-note]').innerText(), 200) : '';
      const text = flat(await dlg.innerText(), 500);
      return { detail: `${err ? 'ERROR ' + err : 'draft: ' + text.slice(0, 250)}${note ? ' | note: ' + note : ''}`, answer: text, rag: err ? 'FAIL' : 'PASS', cause: err ? `draft failed: ${err}` : undefined };
    }, { settle: 1500 });
    await page.keyboard.press('Escape').catch(() => {});
  } catch (e) { note(`cell ${vp}/${theme} crashed: ${e.message.slice(0, 200)}`); res.rows.push({ id: `CELL_${vp}_${theme}`, viewport: vp, theme, rag: 'FAIL', error: `cell crashed: ${e.message.slice(0, 300)}`, consoleErrors: [], pageErrors: [], badResponses: [] }); save(); }
  await ctx.context.close();
}
save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
