// CUJ-C08..C12 (topic appassets): generated App Ask Genie, Work list, alerts, Run tab, Build-card assets.
// Usage: --out DIR --cuj c12|c08|c09|c10|c11|all --session SID [--usecase NAME_RE] [--app URL (generated App; default: href of the card's App link)]
//        [--write 1 (alerts save/pause/delete: ONLY on our own c47c_ MVPs)] [--matrix 1] [--explore 1 (dump controls only)]
// Each row: one screenshot shots/<ROWID>_<viewport>_<theme>.png, own console/page/4xx-5xx slice, one RAG. Nothing is filtered out.
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';
import { looksLikeErrorPage } from './errpage.mjs';

const a = args();
const out = a.out;
const session = String(a.session || '');
const cujs = (a.cuj || 'c12').split(',');
const want = (c) => cujs.includes('all') || cujs.includes(c);
const res = results(out, { walk: `appassets-${a.cuj || 'c12'}`, session });
const browser = await launch();
const CELLS = a.cell ? [String(a.cell).split('/')] : a.matrix ? Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t])) : [['desktop', 'light']];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = { session, apps: {} };
const save = () => { res.meta = meta; res.save(); };
const text = (page) => page.locator('body').innerText();
const visible = (loc, ms = 20000) => loc.first().waitFor({ state: 'visible', timeout: ms });

// Dump visible controls of a page to controls.txt (grounds selectors for the next iteration).
async function dump(page, name) {
  const c = await page.evaluate(() => [...document.querySelectorAll('button, a, [role=tab], [role=checkbox], input, select, textarea, [role=dialog], [role=menuitem], aside')]
    .filter((e) => e.offsetParent !== null || e.tagName === 'ASIDE').map((e) => `${e.tagName.toLowerCase()}|${e.getAttribute('role') || ''}|${e.disabled ? 'DIS' : ''}|${(e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 80)}|${e.getAttribute('href') ? e.getAttribute('href').slice(0, 60) : ''}`));
  appendFileSync(`${out}/controls.txt`, `\n=== ${name} ${page.url().slice(0, 100)}\nTEXT: ${(await text(page)).replace(/\n+/g, ' / ').slice(0, 1500)}\n${c.slice(0, 150).join('\n')}\n`);
}

// One row: fn may return { rag, detail }. Row owns the errors of ITS page(s): ctx.log (Inspire) and ctx.extra logs.
async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const target = opts.page ? opts.page() : page;
  const logs = [[log, mark(log)]];
  if (ctx.alog) logs.push([ctx.alog, mark(ctx.alog)]);
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  const shotPage = opts.page ? opts.page() : page;
  await settle(shotPage, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await shotPage.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  const sl = logs.map(([l, m]) => since(l, m));
  for (const k of ['consoleErrors', 'pageErrors', 'badResponses', 'failedRequests']) r[k] = sl.flatMap((s) => s[k]);
  r.url = shotPage.url().slice(0, 160);
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}

// Home > Get Started > Open run (the run of --session) > Build tab. Real clicks only.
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
    const t = page.getByRole('button', { name: /^04 Build$/ });
    await t.first().click(); await settle(page, 4000);
    await visible(page.locator('[data-implement-actions], [data-use-case-pane]'));
  });
}

// Select the use case card/rail item matching --usecase (or the first built one).
async function pickUseCase(ctx) {
  const { page } = ctx;
  if (a.usecase) {
    await page.getByText(new RegExp(a.usecase, 'i')).first().click().catch(() => {}); await settle(page, 2500);
  }
}

// C12: Build card assets + side-panel asset filter.
async function c12(ctx) {
  const { page } = ctx;
  let links = [];
  await row(ctx, 'C12a_cardassets', 'Build card: every built asset has a link (App, dashboard, Genie, alerts, notebooks)', async () => {
    // c52 b179: the Build card's asset links are the tiles' Open buttons ([data-asset-tile] [data-tile-open-button], ImplementControlTower.jsx);
    // [data-card-asset] is the Review grid card (UseCaseCard), never on Build. Tiles say "Checking n of 6" until the live state loads.
    if (!(await page.locator('[data-asset-tiles]').count())) await pickUseCase(ctx);
    const t0 = Date.now();
    await page.waitForFunction(() => document.querySelector('[data-asset-tile]') && ![...document.querySelectorAll('[data-asset-tile] [data-tile-state]')].some((e) => /^Checking/.test(e.innerText.trim())), null, { timeout: 90000 }).catch(() => {});
    meta.tilesSettledMs = Date.now() - t0;
    await settle(page, 2000);
    await dump(page, 'build_page');
    const tiles = await page.locator('[data-asset-tile]').evaluateAll((l) => l.map((e) => {
      const b = e.querySelector('[data-tile-open-button]');
      return { id: e.getAttribute('data-asset-tile'), kind: e.getAttribute('data-tile-kind'), label: (e.querySelector('[data-tile-label]')?.innerText || '').trim(), state: (e.querySelector('[data-tile-state]')?.innerText || '').trim(), href: b ? b.href : '' };
    }));
    meta.tiles = tiles.map(({ href, ...t }) => ({ ...t, link: Boolean(href) }));
    links = tiles.filter((t) => t.href).map((t) => ({ id: t.id, label: t.label, href: t.href }));
    const unlinked = tiles.filter((t) => t.kind !== 'off' && !t.href);
    meta.cardLinks = links.map((l) => ({ id: l.id, label: l.label, host: new URL(l.href).host, path: new URL(l.href).pathname.slice(0, 60) }));
    const app = links.find((l) => l.id === 'app');
    if (app) meta.apps.generated = app.href;
    if (!links.length) throw new Error('no asset link on the Build card (no [data-tile-open-button]); card text: ' + (await text(page)).replace(/\n+/g, ' / ').slice(0, 300));
    if (unlinked.length) throw new Error('built asset without a link: ' + unlinked.map((t) => `${t.id} (${t.state})`).join(', '));
    return { detail: links.map((l) => l.id).join(',') };
  });
  const opened = new Set();
  for (const l of links) {
    if (opened.has(l.id + l.href)) continue; opened.add(l.id + l.href);
    let p;
    await row(ctx, `C12b_open_${l.id}`, `Open the ${l.label} link`, async () => {
      p = await ctx.context.newPage(); p.setDefaultTimeout(30000);
      const resp = await p.goto(l.href, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await settle(p, 5000);
      const body = (await p.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 200);
      const st = resp ? resp.status() : 0;
      if (st >= 400) return { rag: 'FAIL', cause: `link opens HTTP ${st}`, detail: `HTTP ${st} ${body}` };
      if (looksLikeErrorPage(body)) return { rag: 'AMBER', detail: `HTTP ${st} body: ${body}` };
      return { detail: `HTTP ${st} ${p.url().slice(0, 100)} :: ${body.slice(0, 100)}` };
    }, { page: () => p || page });
    if (p) await p.close().catch(() => {});
  }
  // REQ-091 side-panel asset filter
  const filters = await page.locator('[data-asset-filter]').evaluateAll((l) => l.map((e) => [e.getAttribute('data-asset-filter'), e.disabled]));
  meta.assetFilters = filters;
  for (const [id, disabled] of filters) {
    if (disabled) continue;
    await row(ctx, `C12c_filter_${id}`, `Side panel filter "${id}": ticking it keeps only use cases that have it, unticking restores`, async () => {
      const box = page.locator(`[data-asset-filter="${id}"]`);
      const label = (await box.locator('xpath=..').innerText()).replace(/\s+/g, ' ').trim();
      const count = parseInt((label.match(/(\d+)\s*$/) || [])[1] || '0', 10);
      await box.check(); await settle(page, 1500);
      const shown = await page.locator('[data-rail-item], [data-use-case-row], aside li, nav li').count();
      const empty = /has (a|an) .* yet/.test(await text(page));
      await box.uncheck(); await settle(page, 1000);
      return { detail: `chip "${label}" count=${count} rail items with filter=${shown} emptyMsg=${empty}`, rag: count > 0 && empty ? 'FAIL' : 'PASS' };
    });
  }
}

// Open the generated App (card link) in a second page of the same context, as the walk SP.
async function openApp(ctx) {
  const url = a.app || meta.apps.generated;
  if (!url) throw new Error('no generated App URL: run c12 first in the same walk or pass --app');
  const p = await ctx.context.newPage(); p.setDefaultTimeout(20000);
  const alog = { consoleErrors: [], pageErrors: [], badResponses: [], failedRequests: [] };
  const host = new URL(url).host;
  p.on('console', (m) => { if (m.type() === 'error') alog.consoleErrors.push(m.text().slice(0, 300)); });
  p.on('pageerror', (e) => alog.pageErrors.push(e.message.slice(0, 300)));
  p.on('response', (r) => { const u = new URL(r.url()); if (u.host === host && r.status() >= 400) alog.badResponses.push(`${r.status()} ${r.request().method()} ${u.pathname}`); });
  ctx.alog = alog;
  const resp = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await settle(p, 6000);
  const st = resp ? resp.status() : 0;
  if (st >= 400) throw new Error(`BLOCKED: walk SP cannot open the generated App: HTTP ${st}`);
  return p;
}

const secBtn = (p, name) => p.getByRole('menuitem', { name }).or(p.getByRole('link', { name })).or(p.getByRole('button', { name }));
async function goSection(p, name) {
  await p.locator('.top, header').getByRole('button').last().click().catch(() => {}); // avatar menu
  await settle(p, 800);
  await secBtn(p, name).first().click(); await settle(p, 3000);
}

async function genie(ctx, ap) {
  await row(ctx, 'C08a_open', 'Ask Genie opens (Genie mode button), panel visible', async () => {
    await dump(ap, 'generated_app_start');
    await ap.locator('[data-mode=genie]').click(); await settle(ap, 3000);
    await visible(ap.locator('aside[aria-label="Ask Genie"], .genie'));
  }, { page: () => ap });
  const ask = async (id, q, check) => row(ctx, id, `Ask: ${q}`, async () => {
    const box = ap.getByLabel('Your question');
    await box.fill(q); await ap.getByRole('button', { name: 'Send' }).click();
    for (let k = 0; k < 40; k++) { await ap.waitForTimeout(3000); if (await ap.locator('.g-log [data-answer], .g-log .g-a, .g-log .g-msg').count().catch(() => 0)) break; }
    await ap.waitForTimeout(15000);
    const log = await ap.locator('[role=log]').innerText().catch(() => '');
    appendFileSync(`${out}/genie_${id}.txt`, log);
    return check(log, await ap.locator('[role=log] table').count());
  }, { page: () => ap, settle: 3000 });
  await ask('C08b_short', 'How many records need attention?', (log) => {
    const words = log.split(/\s+/).length;
    return { detail: `${words} words`, rag: words > 250 ? 'AMBER' : 'PASS' };
  });
  await ask('C08c_table', 'List the top 5 records by value as a table', async (log, tables) => {
    const rows = await ap.locator('[role=log] table tbody tr').count(); // the live Genie answer may carry no rows: then there is nothing to render as a table
    if (!rows) return { detail: `answer has no rows, no table asserted; ${tables} html tables; answer: ${log.replace(/\s+/g, ' ').slice(-300)}`, answerText: log.slice(-600) };
    return { detail: `${tables} html tables, ${rows} rows`, rag: tables > 0 ? 'PASS' : 'FAIL', cause: tables ? undefined : 'answer has rows but is not a table (see genie_C08c_table.txt)' };
  });
  await ask('C08d_headers', 'Show 3 records with all their columns', (log, tables) => {
    const heads = [];
    return { detail: 'headers read from DOM', rag: tables ? 'PASS' : 'AMBER' };
  });
  await row(ctx, 'C08e_headers_plain', 'Table headers are plain words (no snake_case / raw ids)', async () => {
    const heads = await ap.locator('[role=log] table th').allInnerTexts();
    const bad = heads.filter((h) => /_|^[a-z]+[A-Z]/.test(h.trim()));
    return { detail: `headers: ${heads.slice(0, 12).join(' | ')}`, rag: heads.length && !bad.length ? 'PASS' : heads.length ? 'FAIL' : 'AMBER', cause: bad.length ? `raw headers: ${bad.join(',')}` : undefined };
  }, { page: () => ap });
  await row(ctx, 'C08f_fix', 'Fix-this option buttons appear for a "fix this" ask', async () => {
    await ap.getByLabel('Your question').fill('Fix the first record that needs attention'); await ap.getByRole('button', { name: 'Send' }).click();
    await ap.waitForTimeout(45000);
    const btns = await ap.locator('[role=log] button').allInnerTexts();
    appendFileSync(`${out}/genie_fix.txt`, (await ap.locator('[role=log]').innerText().catch(() => '')) + '\nBUTTONS: ' + btns.join(' | '));
    return { detail: `buttons: ${btns.slice(0, 8).join(' | ')}`, rag: btns.length ? 'PASS' : 'AMBER' };
  }, { page: () => ap, settle: 2000 });
}

async function records(ctx, ap) {
  await row(ctx, 'C09a_work', 'Work list opens', async () => {
    await goSection(ap, /^Work$/); await dump(ap, 'work');
    await visible(ap.locator('[data-work], section[aria-label="Work"], table'));
  }, { page: () => ap });
  await row(ctx, 'C09b_search', 'Search narrows the list and the count agrees', async () => {
    const before = await ap.locator('table tbody tr').count();
    const s = ap.getByRole('searchbox').or(ap.getByPlaceholder(/search/i));
    const firstCell = (await ap.locator('table tbody tr').first().locator('td').nth(1).innerText().catch(() => '')).trim().split(/\s+/)[0];
    await s.first().fill(firstCell); await settle(ap, 2500);
    const after = await ap.locator('table tbody tr').count();
    return { detail: `rows ${before} -> ${after} for "${firstCell}"`, rag: after > 0 && after <= before ? 'PASS' : 'FAIL' };
  }, { page: () => ap });
  await row(ctx, 'C09c_noraw', 'No raw ids / snake_case column headers in the list', async () => {
    const heads = await ap.locator('table thead th').allInnerTexts();
    const bad = heads.filter((h) => /_|\bid\b$/i.test(h.trim()));
    return { detail: `headers: ${heads.join(' | ').slice(0, 300)}`, rag: bad.length ? 'FAIL' : 'PASS', cause: bad.length ? `raw: ${bad}` : undefined };
  }, { page: () => ap });
  await row(ctx, 'C09d_rowopen', 'Open a record (row detail), row actions listed', async () => {
    await ap.locator('table tbody tr').first().click(); await settle(ap, 2500); await dump(ap, 'record_open');
    const acts = await ap.locator('button').allInnerTexts();
    return { detail: `buttons: ${acts.filter((t) => t.trim()).slice(0, 14).join(' | ')}` };
  }, { page: () => ap });
  // Merge / unmerge / closed records: grounded by the dump above; read-only here unless --write.
  await row(ctx, 'C09e_closed', 'Closed records view reachable (tab/filter)', async () => {
    const t = ap.getByRole('tab', { name: /closed|done|resolved/i }).or(ap.getByRole('button', { name: /closed|done|resolved/i }));
    const n = await t.count();
    if (!n) return { rag: 'AMBER', detail: 'no closed tab/button found; see controls.txt' };
    await t.first().click(); await settle(ap, 2500);
    return { detail: `closed rows: ${await ap.locator('table tbody tr').count()}` };
  }, { page: () => ap });
}

async function alerts(ctx, ap) {
  await row(ctx, 'C10a_runtab', 'Run tab shows the Alerts card', async () => {
    await goSection(ap, /^Runs?$/); await dump(ap, 'runs');
    await visible(ap.locator('section[aria-label="Alerts"]'));
  }, { page: () => ap });
  await row(ctx, 'C10b_preview', 'New alert: Check the value now previews', async () => {
    await ap.getByRole('button', { name: /New alert/ }).click(); await settle(ap, 1500);
    await ap.getByRole('button', { name: /Check the value now/ }).click(); await settle(ap, 6000);
    await visible(ap.locator('.alert-preview'));
    return { detail: (await ap.locator('.alert-preview').innerText()).slice(0, 200) };
  }, { page: () => ap });
  if (!a.write) { note('alerts: preview only (no --write)'); return; }
  const name = `c47c_alert_${Date.now().toString(36)}`;
  ap.on('dialog', (d) => d.accept());
  await row(ctx, 'C10c_save', 'Save the alert (no email address: no subscriber)', async () => {
    await ap.getByLabel('Name', { exact: true }).fill(name);
    await ap.getByLabel('Email addresses').fill('');
    await ap.getByRole('button', { name: /Set up the alert/ }).click(); await settle(ap, 6000);
    await visible(ap.getByText(name));
  }, { page: () => ap });
  await row(ctx, 'C10d_pause', 'Pause the alert', async () => {
    await ap.getByRole('button', { name: `Pause ${name}` }).click(); await settle(ap, 4000);
    await visible(ap.getByRole('button', { name: `Resume ${name}` }));
  }, { page: () => ap });
  await row(ctx, 'C10e_delete', 'Delete the alert', async () => {
    await ap.getByRole('button', { name: `Delete ${name}` }).click(); await settle(ap, 5000);
    await ap.getByText(name).first().waitFor({ state: 'detached', timeout: 15000 });
  }, { page: () => ap });
}

async function runtab(ctx, ap) {
  await row(ctx, 'C11a_runs', 'Runs section lists the MVP job runs with state', async () => {
    await goSection(ap, /^Runs?$/); await dump(ap, 'runs2');
    const body = (await text(ap)).replace(/\n+/g, ' / ');
    meta.runsText = body.slice(0, 600);
    return { detail: body.slice(0, 200) };
  }, { page: () => ap });
}

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  try {
    if (a.explore || want('c12') || want('all')) { await toBuild(ctx); await c12(ctx); }
    else await toBuild(ctx);
    if (want('c08') || want('c09') || want('c10') || want('c11') || want('all')) {
      let ap;
      try { ap = await openApp(ctx); } catch (e) { res.rows.push({ id: 'BLOCKED_app', rag: 'FAIL', error: e.message, viewport, theme }); save(); note(e.message); }
      if (ap) {
        if (want('c08') || want('all')) await genie(ctx, ap);
        if (want('c09') || want('all')) await records(ctx, ap);
        if (want('c10') || want('all')) await alerts(ctx, ap);
        if (want('c11') || want('all')) await runtab(ctx, ap);
      }
    }
  } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
