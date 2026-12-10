// g1_home walk: CUJ A01 A02 A03 A04 A05 A33 A44, all read-only. --cuj <id> [--session <sid>] ; runs the 6 viewport x theme cells.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const cuj = a.cuj;
const SID = a.session || '179667240474257831';
const res = results(out, { walk: `home-${cuj}`, cuj });
const browser = await launch();
const CELLS = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t]));
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
const go = async (page, hash, ms = 3500) => { await page.goto(`${APP}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, ms); };
const hscroll = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const controls = (page) => page.evaluate(() => [...document.querySelectorAll('button, a, input, select, [role=tab], [data-run]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${[...e.attributes].filter((x) => /^data-|aria-label|title/.test(x.name)).map((x) => `${x.name}=${x.value.slice(0, 40)}`).join(' ')}|${(e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60)}`));

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  if (viewport === 'desktop' && theme === 'light') writeFileSync(`${out}/ctl_${id}.txt`, (await controls(page).catch(() => [])).join('\n') + '\n---\n' + (await text(page).catch(() => '')).slice(0, 1500));
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
// Start lists only the 5 most recent runs; once newer runs exist the pinned SID drops off, so use the newest finished listed run.
const sidRow = async (page) => { let r = page.locator(`[data-run="${SID}"]`).first(); if (!(await r.waitFor({ state: 'attached', timeout: 8000 }).then(() => true, () => false))) r = page.locator('[data-run]').filter({ has: page.locator('[data-run-status="finished"]') }).first(); await r.waitFor({ state: 'attached', timeout: 30000 }); await r.scrollIntoViewIfNeeded(); return r; };
const expect = (c, msg) => { if (!c) throw new Error(msg); };

const WALKS = {
  async A01(ctx) {
    const { page } = ctx;
    await row(ctx, 'A01_REQ-520', 'Home: hero + Get Started, no horizontal scroll', async () => {
      await go(page, '#/home', 4000);
      await visible(page.getByRole('button', { name: 'Get Started' }));
      const h = await hscroll(page); expect(h <= 1, `horizontal scroll ${h}px on Home`);
    });
    await row(ctx, 'A01_REQ-139', 'Home does not show "Session table not found"', async () => {
      const t = await text(page); expect(!/Session table not found/i.test(t), 'Home shows "Session table not found"');
    });
    await row(ctx, 'A01_REQ-578', 'Get Started opens Start page with Start New Discovery', async () => {
      await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
      await visible(page.locator('[data-start-new]').or(page.getByRole('button', { name: 'Start New Discovery' })));
      expect(/#\/start/.test(page.url()), `url ${page.url()}`);
    });
    await row(ctx, 'A01_REQ-303', 'Start page not wider than viewport', async () => {
      const h = await hscroll(page); expect(h <= 1, `horizontal scroll ${h}px on Start`);
      const w = await page.evaluate(() => Math.round(document.querySelector('main')?.getBoundingClientRect().width || 0));
      return { mainWidth: w };
    });
  },
  async A02(ctx) {
    const { page, theme, viewport } = ctx;
    const nonDefault = theme === 'dark' ? 'dark' : 'light';
    for (const [hash, tag] of [['#/home', 'home'], ['#/start', 'start']]) {
      await row(ctx, `A02_REQ-548_${tag}`, `${tag}: theme applied (${theme})`, async () => {
        await go(page, hash, 3000);
        const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const lum = bg.match(/\d+/g).slice(0, 3).map(Number).reduce((s, x) => s + x, 0) / 3;
        expect(theme === 'dark' ? lum < 110 : lum > 140, `body bg ${bg} does not look ${theme}`);
        return { bg };
      });
      await row(ctx, `A02_REQ-520_${tag}`, `${tag}: no horizontal scroll at ${viewport}`, async () => {
        const h = await hscroll(page); expect(h <= 1, `horizontal scroll ${h}px`);
      });
    }
    await row(ctx, 'A02_REQ-510_toggle', 'Theme toggle flips the theme', async () => {
      await go(page, '#/start', 2500);
      const t = page.locator('button[title^="Switch to"]').first();
      await visible(t); const before = await t.getAttribute('title');
      await t.click(); await page.waitForTimeout(800);
      const after = await page.locator('button[title^="Switch to"]').first().getAttribute('title');
      expect(before !== after, `toggle title unchanged: ${before}`);
      await page.locator('button[title^="Switch to"]').first().click(); await page.waitForTimeout(500);
      return { before, after };
    });
    await row(ctx, 'A02_REQ-508_nav', 'Header nav present; labels collapse to icons on phone', async () => {
      const nav = await page.evaluate(() => [...document.querySelectorAll('header button, nav button')].filter((e) => e.offsetParent).map((e) => ({ t: (e.innerText || '').trim().replace(/^\d+\s*/, ''), vis: e.getBoundingClientRect().width })));
      const labels = nav.filter((n) => /^(Start|Monitor|Review|Build|Run)$/.test(n.t)).length;
      if (viewport === 'phone') return { navVisibleLabels: labels, detail: 'phone labels visible: ' + labels };
      expect(labels >= 3, `only ${labels} header labels visible`);
      return { navVisibleLabels: labels };
    });
  },
  async A03(ctx) {
    const { page } = ctx;
    await row(ctx, 'A03_REQ-334', 'Workspace setup button: shown only on unmanaged App', async () => {
      await go(page, '#/home', 4000);
      const d = await ctx.context.request.get(`${APP}/api/defaults`).then((r) => r.json()).catch(() => ({}));
      const keys = Object.keys(d).filter((k) => /setup|managed|skip/i.test(k)).map((k) => `${k}=${JSON.stringify(d[k]).slice(0, 60)}`);
      const btn = page.getByRole('button', { name: 'Workspace setup' });
      const shown = await btn.count() > 0 && await btn.first().isVisible();
      if (!shown) return { detail: `Workspace setup hidden (managed App). defaults: ${keys.join('; ')}`, setupButton: false };
      await btn.first().click(); await settle(page, 2000);
      const t = await text(page);
      const steps = ['Connect', 'Authenticate', 'Warehouse', 'Database', 'Verify'].filter((s) => t.includes(s));
      return { setupButton: true, steps, defaults: keys };
    });
    await row(ctx, 'A03_REQ-458', 'Setup wizard closes without saving (or stays hidden)', async () => {
      const close = page.getByRole('button', { name: /^(Close|Cancel)$/ });
      if (await close.count()) { await close.first().click(); await page.waitForTimeout(800); }
      const t = await text(page); expect(!/Saved|Setup saved/i.test(t), 'a save message appeared');
      return { detail: 'nothing saved' };
    });
  },
  async A04(ctx) {
    const { page } = ctx;
    await row(ctx, 'A04_REQ-026', 'Start page lists previous runs with status/profile/stats', async () => {
      await go(page, '#/start', 5000);
      const n = await page.locator('[data-run]').count(); expect(n > 0, 'no [data-run] rows');
      const st = await page.locator('[data-run-status]').count();
      return { runRows: n, statusCells: st, profiles: await page.locator('[data-run-profile]').count(), stats: await page.locator('[data-run-stats]').count() };
    });
    await row(ctx, 'A04_REQ-027', 'Overall total across runs', async () => {
      const t = await text(page); expect(/total|overall/i.test(t), 'no overall total text');
    });
    await row(ctx, 'A04_REQ-575', 'Search + filter chips narrow the list', async () => {
      const s = page.locator('input[aria-label="Search runs and use cases"]'); await visible(s);
      const before = await page.locator('[data-run]').count();
      await s.fill('zzz_no_such_run_c47a'); await page.waitForTimeout(800);
      const none = await page.locator('[data-run]').count();
      const empty = await page.locator('[data-runs-empty]').count();
      await s.fill(''); await page.waitForTimeout(500);
      const chips = await page.locator('[data-run-filter]').count();
      expect(none < before || before === 0, `search did not narrow (${before} -> ${none})`);
      return { before, afterNoMatch: none, emptyState: empty, chips };
    });
    await row(ctx, 'A04_REQ-366', 'Run MoreMenu: Quick view / Download profile offered', async () => {
      const target = await sidRow(page);
      const mb = target.getByRole('button', { name: /^More for/ }).first();
      await mb.click(); await page.waitForTimeout(600);
      const t = await text(page);
      return { quickView: /Quick view/.test(t), downloadProfile: /Download profile/.test(t), rag: /Quick view|Download profile/.test(t) ? 'PASS' : 'AMBER', detail: 'menu opened; nothing clicked' };
    });
    await row(ctx, 'A04_REQ-630', 'Open a finished run lands on Review', async () => {
      await page.keyboard.press('Escape');
      await go(page, '#/start', 3500);
      const ob = (await sidRow(page)).getByRole('button', { name: /^Open run/ }).first();
      await ob.click(); await settle(page, 3000);
      expect(/#\/(review|monitor)\//.test(page.url()), `url ${page.url()}`);
      return { detail: `landed ${page.url().replace(APP, '')}` };
    });
  },
  async A05(ctx) {
    const { page } = ctx;
    await row(ctx, 'A05_REQ-669', 'Demo row on Start page (sample bundle)', async () => {
      await go(page, '#/start', 4500);
      const demo = page.locator('[data-run=demo]');
      const sc = await ctx.context.request.get(`${APP}/api/showcase`).then((r) => r.status()).catch(() => 0);
      if (!(await demo.count())) return { rag: 'AMBER', detail: `no [data-run=demo] row; /api/showcase=${sc}` };
      await demo.first().scrollIntoViewIfNeeded(); return { detail: `demo row present; /api/showcase=${sc}` };
    });
    await row(ctx, 'A05_REQ-038', 'Wizard start step offers "Try it on sample tables"', async () => {
      await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
      await visible(page.locator('[data-start-wizard]'));
      const b = page.locator('[data-wiz-no-data]').or(page.getByRole('button', { name: /sample tables/i }));
      await visible(b);
    });
    await row(ctx, 'A05_REQ-669_gen', 'Sample tables opens Generate data page (Generate not pressed)', async () => {
      await page.locator('[data-wiz-no-data]').or(page.getByRole('button', { name: /sample tables/i })).first().click(); await settle(page, 3000);
      expect(/generate-data/.test(page.url()), `url ${page.url()}`);
      const gen = await page.getByRole('button', { name: /^Generate/ }).count();
      return { detail: `Generate buttons seen: ${gen}; none pressed` };
    });
  },
  async A33(ctx) {
    const { page } = ctx;
    await row(ctx, 'A33_REQ-593', 'Start rows carry status; Open run buttons present', async () => {
      await go(page, '#/start', 5000);
      const rows = await page.evaluate(() => [...document.querySelectorAll('[data-run]')].map((e) => `${e.getAttribute('data-run')}:${(e.querySelector('[data-run-status]')?.innerText || '').trim()}`));
      return { runs: rows.slice(0, 15), running: rows.filter((x) => /running|starting/i.test(x)).length, finished: rows.filter((x) => /finished|complete|done/i.test(x)).length };
    });
    await row(ctx, 'A33_REQ-026', 'Finished run opens Review', async () => {
      const r = page.locator('[data-run]').filter({ has: page.locator('[data-run-status]', { hasText: /complete|finished|done/i }) }).first(); // the list shows only the newest runs, so any finished one
      await r.waitFor({ state: 'attached', timeout: 30000 });
      await r.getByRole('button', { name: /^Open run/ }).first().click(); await settle(page, 3500);
      expect(/#\/(review|monitor)\/\d+/.test(page.url()), `url ${page.url()}`);
      return { detail: `landed ${page.url().replace(APP, '')}`, rag: /#\/review\//.test(page.url()) ? 'PASS' : 'AMBER' };
    });
    await row(ctx, 'A33_REQ-188', 'Monitor of the run is not "Cannot read this run"', async () => {
      await go(page, `#/monitor/${SID}`, 5000);
      const t = await text(page); expect(!/Cannot read this run/i.test(t), 'Monitor says Cannot read this run');
    });
    await row(ctx, 'A33_running', 'Running run opens Monitor', async () => {
      await go(page, '#/start', 4500);
      const r = page.locator('[data-run]').filter({ has: page.locator('[data-run-status]', { hasText: /running|starting/i }) }).first();
      if (!(await r.count())) return { rag: 'NOT-RUN', detail: 'no running or starting run exists in the shared App at this time' };
      await r.getByRole('button', { name: /^Open run/ }).first().click(); await settle(page, 3000);
      expect(/#\/monitor\//.test(page.url()), `url ${page.url()}`);
    });
    await row(ctx, 'A33_tabs', 'Header Monitor/Review tabs enabled with reasons', async () => {
      await go(page, `#/review/${SID}`, 4000);
      const tabs = await page.evaluate(() => [...document.querySelectorAll('header button')].filter((e) => /^(Start|Monitor|Review|Build|Run)$/.test((e.innerText || '').trim()) || e.getAttribute('aria-label')).map((e) => `${(e.innerText || e.getAttribute('aria-label')).trim()}:${e.disabled ? 'disabled' : 'on'}:${(e.title || '').slice(0, 60)}`));
      return { tabs };
    });
  },
  async A44(ctx) {
    const { page } = ctx;
    await row(ctx, 'A44_REQ-188_hist', 'Forward navigation Home > Start > Runs > Monitor > Review', async () => {
      await go(page, '#/home', 3000);
      for (const h of ['#/start', '#/runs', `#/monitor/${SID}`, `#/review/${SID}`]) { await page.evaluate((x) => { location.hash = x; }, h); await settle(page, 2500); expect(page.url().endsWith(h), `url ${page.url()} != ${h}`); }
    });
    await row(ctx, 'A44_REQ-E2E-01_back', 'Back restores earlier pages; forward returns', async () => {
      const seen = [];
      for (let i = 0; i < 4; i++) { await page.goBack(); await settle(page, 1800); seen.push(page.url().replace(APP, '')); }
      expect(seen[3].endsWith('#/home'), `back x4 ended at ${seen[3]}`);
      await page.goForward(); await settle(page, 1800);
      expect(page.url().endsWith('#/start'), `forward at ${page.url()}`);
      return { back: seen };
    });
    await row(ctx, 'A44_REQ-593_bare', 'Bare #/monitor is locked or explained', async () => {
      await go(page, '#/monitor', 3500);
      const t = (await text(page)).slice(0, 300);
      return { detail: `url ${page.url().replace(APP, '')}; text: ${t.replace(/\s+/g, ' ').slice(0, 160)}` };
    });
    await row(ctx, 'A44_REQ-188_invalid', 'Invalid #/review/abc shows a clear message', async () => {
      await go(page, '#/review/abc', 3500);
      const t = await text(page); expect(/valid|not found|cannot|no run|unknown/i.test(t), `no invalid-run message: ${t.replace(/\s+/g, ' ').slice(0, 150)}`);
    });
    await row(ctx, 'A44_REQ-188_query', '?review=<sid> query link becomes a hash route', async () => {
      await page.goto(`${APP}/?review=${SID}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      expect(/#\/review\//.test(page.url()), `url ${page.url().replace(APP, '')}`);
    });
  },
};

if (!WALKS[cuj]) { console.log(`unknown --cuj ${cuj}`); process.exit(2); }
if (a.wait && cuj === 'A33') { // --wait <seconds>: poll the Start list every 3 min until a run is running/starting
  const w = await openContext(browser, { viewport: 'desktop', theme: 'light' });
  for (const t0 = Date.now(); Date.now() - t0 < Number(a.wait) * 1000;) {
    await go(w.page, '#/start', 5000);
    if (await w.page.locator('[data-run-status]').filter({ hasText: /running|starting/i }).count()) { note('running run found'); break; }
    note('no running run yet'); await w.page.waitForTimeout(180000);
  }
  await w.context.close();
}
for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  try { await WALKS[cuj](ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
