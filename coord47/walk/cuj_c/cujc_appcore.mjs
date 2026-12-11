// WS-CUJ-C appcore: C06 header/nav/tour/help, C07 dashboard+KPI target, C24 settings/feedback, C23 switcher, on a generated MVP App.
// Args: --out dir --cuj c06,c07,c23,c24 [--session <discover session>] [--uc <use case name>] [--app <generated app url>] [--ours] [--siblings "name1,name2"] [--target <number>] [--matrix]
// Read-only unless --ours (target save, feedback send). Token comes from walklib (never logged).
import { writeFileSync } from 'node:fs';
import { centreVerdict } from './header_centre.mjs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const cujs = String(a.cuj || 'c06,c07,c23,c24').split(',');
const res = results(out, { walk: 'appcore', cujs, session: a.session || null, ours: !!a.ours });
const browser = await launch();
const CELLS = a.matrix ? Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t])) : [['desktop', 'light'], ['laptop', 'light']];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
let appUrl = (a.app || '').replace(/\/$/, '');
const meta = { appUrl: appUrl ? new URL(appUrl).host : null };

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  if (appUrl) r.url = r.url.replace(appUrl, '<mvp>');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error ? 'FAIL' : dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const text = (page) => page.locator('body').innerText();
const need = (cond, msg) => { if (!cond) throw new Error(msg); };

// C06 entry: Home > Runs > the Discover run > use case list; Open MVP selects the card, the "Open App" link carries the generated App URL.
async function fromCard(ctx) {
  const { page } = ctx;
  await row(ctx, 'C06_card', 'Build page: Open MVP card, Open App link (REQ-063)', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    const runs = page.getByRole('link', { name: /Runs|My runs/ }).or(page.getByRole('button', { name: /Runs|My runs/ }));
    if (await runs.count()) { await runs.first().click(); await settle(page, 2500); }
    if (a.session) {
      const link = page.locator(`a[href*="${a.session}"], [data-session="${a.session}"]`);
      if (await link.count()) { await link.first().click(); await settle(page, 3000); }
      else { await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000); meta.deepLink = true; }
    }
    const open = page.getByRole('button', { name: 'Open MVP' });
    const n = await open.count(); meta.openMvpButtons = n;
    need(n > 0, 'no Open MVP button on the page (no built MVP in this run)');
    await open.first().click(); await settle(page, 2500);
    const links = await page.locator('[data-card-asset=app], a:has-text("Open App")').evaluateAll((l) => l.map((x) => x.href));
    need(links.length, 'Open MVP did not expose an Open App link');
    meta.cardAppLinks = links.map((u) => new URL(u).host);
    if (!appUrl) appUrl = links[0].replace(/\/$/, '');
    meta.appUrl = new URL(appUrl).host;
  });
}

async function openApp(ctx) {
  const { page } = ctx;
  const resp = await page.goto(appUrl + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  meta.openStatus = resp?.status();
  await page.locator('[data-ready]').first().waitFor({ state: 'visible', timeout: 60000 });
  await settle(page, 2500);
}
const avatar = (page) => page.locator('[data-avatar-menu] button.av-b');
async function menu(page, name) {
  if (!(await page.locator('.av-menu').count())) await avatar(page).click();
  await page.getByRole('menuitem', { name }).first().click(); await settle(page, 1500);
}

async function c06(ctx) {
  const { page } = ctx;
  await row(ctx, 'C06_open', 'Generated App opens with the walk token (REQ-063)', async () => {
    await openApp(ctx);
    need(meta.openStatus < 400, `HTTP ${meta.openStatus} opening the generated App`);
  });
  await row(ctx, 'C06_header', 'Header: title one line and centred (REQ-110/111)', async () => {
    const g = await page.evaluate(() => {
      const t = document.querySelector('[data-switcher] .switch-t b'); const h = document.querySelector('header.top');
      const r = t.getBoundingClientRect(); const hr = h.getBoundingClientRect(); const lh = parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.3;
      // free middle region: right edge of the header children left of the title (logo) to the left edge of those right of it (avatar)
      let freeL = hr.left, freeR = hr.right;
      for (const c of h.children) { if (c.contains(t)) continue; const b = c.getBoundingClientRect(); if (!b.width) continue; if (b.left + b.width / 2 < r.left + r.width / 2) freeL = Math.max(freeL, b.right); else freeR = Math.min(freeR, b.left); }
      return { text: t.textContent, w: r.width, h: r.height, lineH: lh, cx: r.left + r.width / 2, vw: innerWidth, hdrCx: hr.left + hr.width / 2, freeL, freeR, measured: true, overflow: h.scrollWidth > h.clientWidth + 1 };
    });
    meta.header = g;
    const lines = Math.round(g.h / g.lineH);
    need(lines <= 1, `title wraps to ${lines} lines (w=${Math.round(g.w)} h=${Math.round(g.h)})`);
    need(!g.overflow, 'header overflows horizontally');
    const v = centreVerdict(g);
    return { lines, centreOffsetPx: Math.round(v.off), rag: v.rag, detail: v.detail };
  });
  await row(ctx, 'C06_nav', 'Nav: menu lists Dashboard, Settings, theme, tour (REQ-015/016)', async () => {
    await avatar(page).click(); await page.locator('.av-menu').waitFor();
    const items = await page.locator('.av-menu [role=menuitem]').allInnerTexts();
    meta.menuItems = items;
    need(items.some((t) => /Settings/.test(t)), 'no Settings entry'); need(items.some((t) => /tour/i.test(t)), 'no tour entry');
    await page.keyboard.press('Escape');
  });
  await row(ctx, 'C06_tour', 'Take the tour opens, steps, can be skipped (REQ-018)', async () => {
    await menu(page, /Take the tour/);
    await page.locator('.tour-pop').waitFor({ timeout: 15000 });
    const first = await page.locator('.tour-step').innerText();
    await page.locator('[data-tour-next]').first().click({ timeout: 15000 }); await page.waitForTimeout(600);
    const second = await page.locator('.tour-step').innerText().catch(() => '');
    need(first !== second, `tour did not advance (${first})`);
    await page.locator('[data-tour-skip]').first().click({ timeout: 15000 }); await page.waitForTimeout(600);
    need(!(await page.locator('.tour-pop').count()), 'tour still open after skip');
  });
  await row(ctx, 'C06_help', 'Per-section help icons open a help dialog (REQ-055)', async () => {
    if (await page.locator('[data-genie-full]').count()) { await page.locator('[data-mode=screen]').click(); await settle(page, 1000); }
    await menu(page, /Dashboard/).catch(() => {});
    const n = await page.locator('[data-section-help]').count(); meta.helpIcons = n;
    need(n > 0, 'no section help icon on the dashboard');
    await page.locator('[data-section-help]').first().click(); await page.waitForTimeout(800);
    need(await page.locator('.tour-pop, [role=dialog]').count(), 'help icon opened nothing');
    await page.keyboard.press('Escape');
  });
  await row(ctx, 'C06_ask', 'Ask (Genie) open: title not letter-per-line (REQ-168)', async () => {
    await page.locator('[data-mode=genie]').click(); await settle(page, 2000);
    const g = await page.evaluate(() => { const t = document.querySelector('[data-switcher] .switch-t b'); const r = t.getBoundingClientRect(); return { w: r.width, h: r.height, fs: parseFloat(getComputedStyle(t).fontSize) }; });
    meta.askHeader = g;
    need(g.h <= g.fs * 2.2, `title ${Math.round(g.w)}x${Math.round(g.h)} px with Ask open (wraps)`);
    need(g.w > 0, `title only ${Math.round(g.w)} px wide with Ask open`);
    await page.locator('[data-mode=screen]').click();
  });
}

const money = (t) => [...t.matchAll(/[$€£]\s?\d[\d,]*(?:\.\d+)?\s?[KMB]?|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|AED|EUR)\b/g)].map((m) => m[0].trim());
let kpiBefore = null;
async function c07(ctx) {
  const { page } = ctx;
  await row(ctx, 'C07_charts', 'Dashboard: charts load, no error tiles (REQ-061)', async () => {
    await openApp(ctx);
    meta.landedMode = page.url().split('/').pop(); // phone can land with the Ask panel open; leave it, then open Dashboard from the menu
    if (/genie/.test(meta.landedMode)) await page.locator('[data-mode=screen]').click({ timeout: 5000 }).catch(() => {});
    await menu(page, /Dashboard/).catch(() => {});
    await page.waitForFunction(() => document.querySelectorAll('canvas, .echarts, svg.chart, [data-tile] svg').length > 0, null, { timeout: 10000 }).catch(() => {});
    const g = await page.evaluate(() => ({ charts: document.querySelectorAll('canvas, .echarts, svg.chart, [data-tile] svg').length, errs: [...document.querySelectorAll('.tile-err,[role=alert]')].map((e) => e.innerText.slice(0, 120)), tiles: document.querySelectorAll('[data-tile]').length }));
    meta.dash = g;
    need(g.charts > 0, 'no chart rendered'); need(!g.errs.length, `error tiles: ${g.errs.join(' | ')}`);
  });
  await row(ctx, 'C07_kpi', 'KPI strip shows values and gap lines (REQ-067/068)', async () => {
    const t = await page.locator('.kpi-note, [data-kpi-note]').allInnerTexts();
    kpiBefore = t; meta.kpiNotes = t;
    need(await page.locator('[data-top-value], .kpi').count(), 'no KPI');
    return { detail: `${t.length} KPI notes: ${t.join(' / ').slice(0, 300)}` };
  });
  await row(ctx, 'C07_money', 'Money figures use one currency and format (REQ-061)', async () => {
    const m = money(await text(page)); meta.money = m.slice(0, 40);
    const syms = new Set(m.map((x) => x.replace(/[\d.,\sKMB]/g, '')));
    return { rag: syms.size <= 1 ? 'PASS' : 'FAIL', detail: `${m.length} money strings, symbols ${[...syms].join(',')}: ${m.slice(0, 12).join(' | ')}` };
  });
  if (a.ours) await row(ctx, 'C07_target', 'Set a KPI target; the gap line updates (REQ-013)', async () => {
    await menu(page, /Settings/);
    const rowEl = page.locator('[data-group] tr[data-setting]').filter({ hasText: /target/i }).first();
    need(await rowEl.count(), 'no target setting row');
    await rowEl.getByRole('button', { name: /^Change/ }).click();
    const input = rowEl.locator('input[name^=setting_]').first();
    const was = await input.inputValue();
    const val = a.target || String(Math.max(1, Math.round((Number(was.replace(/[^\d.]/g, '')) || 100) * 1.1)));
    await input.fill(val);
    await rowEl.locator('input[name=setting_note]').fill('c47c walk');
    await rowEl.getByRole('button', { name: 'Save' }).click(); await settle(page, 3000);
    await menu(page, /Dashboard/); await page.waitForTimeout(5000);
    const after = await page.locator('.kpi-note, [data-kpi-note]').allInnerTexts();
    meta.kpiAfter = after; meta.targetWas = was; meta.targetNow = val;
    return { rag: JSON.stringify(after) !== JSON.stringify(kpiBefore) ? 'PASS' : 'AMBER', detail: `target ${was} -> ${val}; gap lines before ${JSON.stringify(kpiBefore)} after ${JSON.stringify(after)} (a run may be needed for a new gap, setting says it applies at next run)` };
  });
}

async function c24(ctx) {
  const { page } = ctx;
  await row(ctx, 'C24_settings', 'Settings: measure and target rows listed (REQ-013)', async () => {
    await openApp(ctx); await menu(page, /Settings/);
    await page.locator('[data-settings]').waitFor();
    const rows = await page.locator('tr[data-setting]').evaluateAll((l) => l.map((r) => r.dataset.setting));
    meta.settings = rows; need(rows.length, 'no setting rows');
  });
  await row(ctx, 'C24_save_disabled', 'Disabled Save says what is missing (REQ-110)', async () => {
    const rowEl = page.locator('tr[data-setting]').filter({ has: page.getByRole('button', { name: /^Change/ }) }).first();
    need(await rowEl.count(), 'no editable setting (not an owner?)');
    await rowEl.getByRole('button', { name: /^Change/ }).click();
    const input = rowEl.locator('input[name^=setting_]').first();
    await input.fill('abc'); await page.waitForTimeout(600);
    const save = rowEl.getByRole('button', { name: 'Save' });
    need(await save.isDisabled(), 'Save enabled for a non-number');
    const why = (await save.getAttribute('title')) || (await save.getAttribute('aria-describedby')) || (await rowEl.locator('[role=alert]').allInnerTexts()).join(' ');
    meta.saveWhy = why;
    await rowEl.getByRole('button', { name: 'Cancel' }).click();
    need(why && why.length > 8, 'disabled Save gives no reason');
  });
  await row(ctx, 'C24_feedback', 'Report an issue form; Send disabled until text (REQ-054)', async () => {
    await page.locator('[data-feedback-open]').first().click(); await page.waitForTimeout(800);
    need(await page.locator('[data-feedback-form]').count(), 'feedback form did not open');
    need(await page.locator('[data-feedback-send]').isDisabled(), 'Send enabled with empty text');
    if (a.ours) {
      await page.locator('textarea[name=feedback_text]').fill('c47c walk report, safe to ignore');
      await page.locator('[data-feedback-send]').click(); await settle(page, 3000);
    } else await page.keyboard.press('Escape');
  });
  await row(ctx, 'C24_reported', 'Reported issues list (REQ-049)', async () => {
    const list = page.locator('[data-feedback-list], [data-feedback-empty], [data-feedback-missing]');
    await list.first().waitFor({ timeout: 15000 });
    meta.reported = { items: await page.locator('[data-feedback-item]').count(), empty: await page.locator('[data-feedback-empty]').count(), missing: await page.locator('[data-feedback-missing]').count() };
    need(!meta.reported.missing, 'App was built before it kept reported issues');
  });
}

async function c23(ctx) {
  const { page } = ctx;
  await row(ctx, 'C23_switcher', 'Switcher lists delivered siblings (REQ-011)', async () => {
    await openApp(ctx);
    await page.locator('[data-switcher]').click(); await page.waitForTimeout(1500);
    const sib = await page.locator('[data-sibling]').allInnerTexts(); meta.siblingsShown = sib;
    const own = await page.locator('.switch-i').allInnerTexts(); meta.switcherItems = own;
    const want = String(a.siblings || '').split(',').map((s) => s.trim()).filter(Boolean);
    const miss = want.filter((w) => !(sib.join('\n') + own.join('\n')).includes(w));
    need(!miss.length, `siblings missing from switcher: ${miss.join(', ')}`);
    need(sib.length || own.length > 1, 'switcher lists no sibling');
  });
  await row(ctx, 'C23_fresh', 'Switcher stays fresh: reopening re-reads siblings (REQ-065)', async () => {
    const before = JSON.stringify(meta.siblingsShown);
    const p = page.waitForResponse((r) => /\/api\/(app|hub)|siblings/.test(r.url()), { timeout: 15000 }).catch(() => null);
    await page.keyboard.press('Escape'); await page.locator('[data-switcher]').click();
    const resp = await p; meta.refetched = !!resp;
    await page.waitForTimeout(1500);
    const now = JSON.stringify(await page.locator('[data-sibling]').allInnerTexts());
    return { rag: resp ? 'PASS' : 'AMBER', detail: `reopen refetch=${!!resp}; list before ${before} now ${now}; compare after a sibling rebuild by re-running with the new names` };
  });
}

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  const host = new URL(APP).host;
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  try {
    if (a.session && !appUrl) await fromCard(ctx);
    need(appUrl, 'no generated App url: pass --app or --session');
    const mh = new URL(appUrl).host;
    ctx.page.on('response', async (r) => { if (new URL(r.url()).host === mh && mh !== host && r.status() >= 400) { ctx.log.badResponses.push(`${r.status()} ${r.request().method()} <mvp>${new URL(r.url()).pathname}`); ctx.bodies.push(`${r.status()} <mvp>${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); } });
    ctx.page.on('requestfailed', (r) => { if (new URL(r.url()).host === mh && mh !== host) ctx.log.failedRequests.push(`${r.method()} <mvp>${new URL(r.url()).pathname} ${r.failure()?.errorText}`); });
    if (cujs.includes('c06')) await c06(ctx);
    if (cujs.includes('c07')) await c07(ctx);
    if (cujs.includes('c24')) await c24(ctx);
    if (cujs.includes('c23')) await c23(ctx);
  } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
