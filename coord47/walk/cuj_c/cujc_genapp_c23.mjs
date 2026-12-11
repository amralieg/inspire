// WS-CUJ-C genapp C23: generated-App use case switcher lists every delivered sibling MVP of one business (REQ-011), stays fresh (REQ-065).
// READ-ONLY: navigation and GETs only; never vibes, rebuilds or edits any MVP. Rows: C23_cards, C23_switcher, C23_fresh, C23_symmetry.
// Args: --out dir --session <discover session> [--app1 url] [--app2 url] (fallback only, AMBER when used) [--uc1 "<MVP #1 use case title>"] [--uc2 "<MVP #2 use case title>"] [--quick] (default: full viewport x theme matrix)
// Selectors: see coord47/ws/cuj_c_genapp_c.md. Token comes from walklib (never logged).
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const res = results(out, { walk: 'genapp_c23', session: a.session || null, uc1: a.uc1 || null, uc2: a.uc2 || null });
const browser = await launch();
const CELLS = a.quick ? [['desktop', 'light']] : Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t]));
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const meta = {};
const need = (cond, msg) => { if (!cond) throw new Error(msg); };
const norm = (u) => String(u || '').replace(/[#?].*$/, '').replace(/\/+$/, '');

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, opts.settle ?? 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row';
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}

// Review page (#/review/<session>) renders table rows (UseCaseRow.jsx): a built use case shows an "Open MVP" button (UseCaseRow.jsx:37), no App link.
// Truth source: titles ([data-row-name]) of rows with an Open MVP button, checked against the "MVPs live" counter (ResultsBusiness.jsx:20-37).
// App url of a card: Open MVP leads to the Build page (App.jsx:426 openImplement), whose App tile is li[data-asset-tile=app] a[data-tile-open=asset] (ImplementControlTower.jsx:242-256).
const tnorm = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
async function gotoReview(ctx) {
  const { page } = ctx;
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  const runs = page.getByRole('link', { name: /Runs|My runs/ }).or(page.getByRole('button', { name: /Runs|My runs/ }));
  if (await runs.count()) { await runs.first().click(); await settle(page, 2500); }
  const link = page.locator(`a[href*="${a.session}"], [data-session="${a.session}"]`);
  if (await link.count()) { await link.first().click(); await settle(page, 3000); }
  else { await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000); meta.deepLink = true; }
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 });
  await settle(page, 1500);
}
const mvpRows = (page) => page.locator('[data-use-case-row]').filter({ has: page.getByRole('button', { name: /^Open MVP$/ }) });
async function readCards(ctx) {
  const { page } = ctx;
  await gotoReview(ctx);
  const live = page.locator('button[aria-label^="MVPs live:"]');
  meta.liveCounter = (await live.count()) ? Number(((await live.first().getAttribute('aria-label')) || '').replace(/\D+/g, '')) : null;
  const titles = await mvpRows(page).locator('[data-row-name]').evaluateAll((els) => els.map((e) => e.innerText.trim()));
  meta.openMvpTitles = titles;
  return titles.map((title) => ({ title, href: '' }));
}
// Click Open MVP of the row with this title and read the App tile link of the Build page; '' when the page shows none.
async function appUrlOf(ctx, title) {
  const { page } = ctx;
  await gotoReview(ctx);
  const row = mvpRows(page).filter({ has: page.locator('[data-row-name]', { hasText: title }) }).first();
  await row.getByRole('button', { name: /^Open MVP$/ }).click(); await settle(page, 3000);
  const tile = page.locator('li[data-asset-tile=app] a[data-tile-open="asset"]');
  const ok = await tile.first().waitFor({ state: 'attached', timeout: 20000 }).then(() => true, () => false);
  if (!ok) return '';
  const hrefs = await tile.evaluateAll((els) => els.map((e) => e.href));
  const own = await page.locator('li[data-asset-tile=app]').evaluateAll((els, t) => els.map((li) => {
    let n = li; while (n && !(n.innerText || '').toLowerCase().includes(t)) n = n.parentElement;
    const l = li.querySelector('a[data-tile-open="asset"]'); return n && l && n.querySelectorAll('li[data-asset-tile=app]').length === 1 ? l.href : '';
  }), tnorm(title));
  return own.find(Boolean) || (hrefs.length === 1 ? hrefs[0] : '');
}

async function openSwitcher(page) {
  const sw = page.locator('[data-switcher]');
  await sw.waitFor({ state: 'visible' });
  if (!(await sw.isEnabled())) {
    // Evidence for the cause: what ./api/app answered (siblings is read live, else the build-time list) and what the page rendered.
    const api = await page.evaluate(async () => {
      try { const r = await fetch('./api/app', { credentials: 'same-origin' }); const t = await r.text(); let sib = ''; try { sib = JSON.stringify(JSON.parse(t).siblings); } catch (e) { sib = 'unparsable'; }
        return { status: r.status, body: t.slice(0, 600), siblings: String(sib).slice(0, 300) }; } catch (e) { return { status: 0, body: String(e).slice(0, 300), siblings: '' }; }
    });
    const markup = await page.locator('[data-siblings]').evaluateAll((l) => l.map((x) => x.outerHTML.slice(0, 400))).catch(() => []);
    throw new Error(`switcher button is disabled (single page and no siblings); GET ./api/app status=${api.status} siblings=${api.siblings} body[0:600]=${api.body}; [data-siblings] markup=${JSON.stringify(markup)}`);
  }
  await sw.click();
  await page.locator('[data-siblings]').waitFor({ state: 'visible', timeout: 15000 });
  const items = await page.locator('[data-siblings] a[data-sibling]').evaluateAll((l) => l.map((x) => ({ id: x.getAttribute('data-sibling'), name: x.innerText.trim(), href: x.href })));
  return items;
}
async function openApp(page, url) {
  const resp = await page.goto(norm(url) + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  meta.openStatus = resp?.status();
  await page.locator('[data-ready]').first().waitFor({ state: 'visible', timeout: 60000 });
  await settle(page, 2500);
}

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  const host = new URL(APP).host;
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  ctx.page.on('response', async (r) => { const u = new URL(r.url()); if (u.host !== host && /databricksapps\.com$/.test(u.host) && r.status() >= 400) { ctx.log.badResponses.push(`${r.status()} ${r.request().method()} <mvp ${u.host.slice(0, 12)}>${u.pathname}`); ctx.bodies.push(`${r.status()} <mvp>${u.pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); } });
  const { page } = ctx;
  let cards = [], app1 = '', app2 = '', listed = [];
  try {
    need(a.session, 'pass --session <discover session of business c47c_run1>');
    await row(ctx, 'C23_cards', 'Use case list: delivered MVP cards of the business (source of truth for the switcher)', async () => {
      cards = await readCards(ctx); meta.cards = cards;
      need(cards.length >= 2, `need >= 2 use case rows with an Open MVP button (MVP #1 and #2), found ${cards.length}: ${cards.map((c) => c.title).join('; ')}`);
      need(new Set(cards.map((c) => tnorm(c.title))).size === cards.length, 'two Open MVP rows share one title');
      if (meta.liveCounter != null) need(meta.liveCounter === cards.length, `MVPs live counter ${meta.liveCounter} differs from ${cards.length} rows with Open MVP`);
      const pick = (name, dflt) => (name ? cards.find((c) => tnorm(c.title).includes(tnorm(name))) : dflt);
      const c1 = pick(a.uc1, cards[0]); const c2 = pick(a.uc2, cards.find((c) => c !== c1));
      need(c1 && c2 && c1 !== c2, `could not find rows for --uc1 "${a.uc1}" / --uc2 "${a.uc2}"`);
      const why = [];
      for (const [c, fb, n] of [[c1, a.app1, 1], [c2, a.app2, 2]]) {
        c.href = norm(await appUrlOf(ctx, c.title));
        if (!c.href && typeof fb === 'string') { c.href = norm(fb); why.push(`MVP#${n} App url not shown on the Build page; --app${n} argument used, unverified against the card`); }
        else if (!c.href) why.push(`MVP#${n} App url not found (no Build page App tile, no --app${n}); switcher compared by title only`);
      }
      app1 = c1.href; app2 = c2.href; meta.mvp1 = c1; meta.mvp2 = c2;
      need(!app1 || app1 !== app2, 'two cards share one App url');
      const r = { detail: `${cards.length} Open MVP rows (counter ${meta.liveCounter ?? 'n/a'}): ${cards.map((c) => `"${c.title}"`).join('; ')}; MVP#1 ${app1 ? new URL(app1).host : '?'}, MVP#2 ${app2 ? new URL(app2).host : '?'}` };
      if (why.length || meta.liveCounter == null) { r.rag = 'AMBER'; r.detail += ` | AMBER: ${[...why, ...(meta.liveCounter == null ? ['MVPs live counter not found'] : [])].join('; ')}`; }
      return r;
    });
    need(app1 && app2, 'no MVP #1 / #2 App url (Build page App tile or --app1/--app2)');
    const others = (own) => cards.map((c) => norm(c.href)).filter((u) => u && u !== own).sort();
    const otherTitles = (own) => cards.filter((c) => norm(c.href) !== own).map((c) => tnorm(c.title)).sort();
    const sameTitles = (items, own) => JSON.stringify(items.map((i) => tnorm(i.name)).sort()) === JSON.stringify(otherTitles(own));
    await row(ctx, 'C23_switcher', 'MVP #1 switcher lists every other delivered sibling, not itself (REQ-011)', async () => {
      await openApp(page, app1);
      listed = await openSwitcher(page); meta.listed1 = listed;
      const got = listed.map((i) => norm(i.href)).sort(); const want = others(app1);
      need(listed.length > 0, 'switcher lists no sibling');
      need(!got.includes(app1), 'switcher lists the App itself');
      const miss = want.filter((u) => !got.includes(u)); const known = cards.map((c) => norm(c.href)).filter(Boolean); const extra = got.filter((u) => !known.includes(u) && cards.length <= known.length);
      need(!miss.length, `delivered cards missing from switcher: ${miss.map((u) => new URL(u).host).join(', ')}`);
      need(!extra.length, `switcher lists Apps with no delivered card: ${extra.map((u) => new URL(u).host).join(', ')}`);
      need(sameTitles(listed, app1), `switcher titles ${JSON.stringify(listed.map((i) => i.name))} differ from the card titles ${JSON.stringify(otherTitles(app1))}`);
      need(got.includes(app2), 'MVP #2 not listed in the MVP #1 switcher');
      need(listed.every((i) => i.name && i.href.startsWith('https://') && i.id), 'a sibling row has no name, id or https url');
      const ids = listed.map((i) => i.id); need(JSON.stringify(ids) === JSON.stringify([...ids].sort()), `siblings not sorted by use_case_id: ${ids.join(',')}`);
      return { detail: `lists ${listed.length} sibling(s): ${listed.map((i) => `${i.id} "${i.name}"`).join('; ')}` };
    });
    await row(ctx, 'C23_fresh', 'Reopening the switcher re-reads siblings; list equals the card list (REQ-065, read-only)', async () => {
      const before = JSON.stringify(listed);
      await page.keyboard.press('Escape'); await page.locator('[data-siblings]').waitFor({ state: 'detached', timeout: 5000 });
      const p = page.waitForResponse((r) => /\/api\/app(\?|$)/.test(r.url()) && r.request().method() === 'GET', { timeout: 15000 }).catch(() => null);
      await page.locator('[data-switcher]').click();
      const resp = await p; meta.refetched = !!resp;
      need(resp, 'reopening the switcher did not re-read GET ./api/app (App.jsx:333 refreshSiblings via onOpen, App.jsx:277)');
      need(resp.status() === 200, `GET api/app answered ${resp.status()}`);
      const body = await resp.json().catch(() => null);
      need(body && Array.isArray(body.siblings), 'api/app has no siblings array');
      await page.locator('[data-siblings]').waitFor({ state: 'visible', timeout: 15000 }); await page.waitForTimeout(1000);
      const now = await page.locator('[data-siblings] a[data-sibling]').evaluateAll((l) => l.map((x) => ({ id: x.getAttribute('data-sibling'), name: x.innerText.trim(), href: x.href })));
      need(JSON.stringify(now) === before, `list changed between two opens with no rebuild: ${before} -> ${JSON.stringify(now)}`);
      need(JSON.stringify(body.siblings.map((s) => norm(s.url)).sort()) === JSON.stringify(now.map((i) => norm(i.href)).sort()), 'api/app siblings differ from what the switcher shows');
      need(sameTitles(now, app1), 'switcher titles differ from the use case card titles after reopening');
      need(others(app1).every((u) => now.some((i) => norm(i.href) === u)), 'a known card App url is missing from the switcher after reopening');
      return { detail: `refetch=true (200); ${now.length} sibling(s) equal to the card list; not checkable without a rebuild: new URL/name of a rebuilt sibling showing within the 30 s server cache (shell_sql.py:7727)` };
    });
    await row(ctx, 'C23_symmetry', 'Picking MVP #2 in the switcher opens it; its switcher lists MVP #1 and not itself (REQ-011)', async () => {
      await page.keyboard.press('Escape');
      await openSwitcher(page);
      const target = page.locator(`[data-siblings] a[href^="${app2}"]`).first();
      need(await target.count(), 'MVP #2 link not in switcher');
      await target.click();
      await page.waitForURL((u) => norm(u.href) === app2 || norm(u.href).startsWith(app2), { timeout: 30000 });
      await page.locator('[data-ready]').first().waitFor({ state: 'visible', timeout: 60000 }); await settle(page, 2500);
      const items = await openSwitcher(page); meta.listed2 = items;
      const got = items.map((i) => norm(i.href)).sort();
      need(got.includes(app1), 'MVP #1 not listed in the MVP #2 switcher');
      need(!got.includes(app2), 'MVP #2 switcher lists itself');
      need(sameTitles(items, app2), 'MVP #2 switcher titles differ from the card titles');
      need(others(app2).every((u) => got.includes(u)), 'a known card App url is missing from the MVP #2 switcher');
      return { detail: `MVP #2 lists ${items.length} sibling(s) incl. MVP #1` };
    });
  } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
