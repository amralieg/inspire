// Matrix walk: every read-only screen of the Inspire journey in 6 cells (desktop/laptop/phone x light/dark), a new browser context per cell, as the walk SP.
// Rows SCREEN_viewport_theme: one screenshot, own console/page errors and 4xx/5xx, plus layout checks (phone overflow, theme applied, clipped buttons). Never presses the final launch.
// Args: --session <id> (finished Discover run for monitor/review) [--cells desktop_light,phone_dark,...] (default all 6). Labels copied from journey.mjs.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';
import { UC_SELECT, schemaExpandName } from './walkpick.mjs';

const a = args();
const out = a.out;
const session = a.session || '';
const res = results(out, { walk: 'matrix', session });
const browser = await launch();
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const ALL = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => `${v}_${t}`));
const CELLS = (a.cells ? String(a.cells).split(',') : ALL).map((c) => c.split('_'));
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };

// Layout checks in the page: horizontal overflow (phone), theme really applied, visible buttons clipped off-screen or with clipped text.
const layout = (page, { viewport, theme }) => page.evaluate(({ viewport, theme }) => {
  const de = document.documentElement;
  const bgOf = () => { for (let e = document.body; e; e = e.parentElement) { const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(getComputedStyle(e).backgroundColor); if (m && (m[4] === undefined || +m[4] > 0.5)) return [+m[1], +m[2], +m[3]]; } return [255, 255, 255]; };
  const [r, g, b] = bgOf(); const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const vw = window.innerWidth;
  const step = document.querySelector('[data-wiz-step]'); // wizard open: only its own buttons (the page behind it is checked on its own rows)
  const root = step ? (step.closest('[role=dialog], [aria-modal=true]') || step.parentElement.parentElement) : document;
  const clipped = [...root.querySelectorAll('button, [role=button]')].filter((e) => {
    const rc = e.getBoundingClientRect(); if (!rc.width || !rc.height || getComputedStyle(e).visibility === 'hidden') return false;
    if (e.closest('[aria-hidden=true], [hidden]')) return false;
    for (let p = e.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth + 1) return false; } // deliberate horizontal scroller
    return rc.left < -1 || rc.right > vw + 1 || e.scrollWidth > e.clientWidth + 2;
  }).map((e) => `${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40)}@${Math.round(e.getBoundingClientRect().left)}-${Math.round(e.getBoundingClientRect().right)}`);
  return { scrollWidth: de.scrollWidth, vw, overflowX: viewport === 'phone' ? de.scrollWidth > vw + 1 : false,
    htmlClass: de.className, dataTheme: de.dataset.theme || '', bg: [r, g, b], themeOk: theme === 'dark' ? lum < 0.5 : lum > 0.5, clipped: clipped.slice(0, 10) };
}, { viewport, theme });

async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx;
  if (opts.wiz && ctx.wizBroken) { res.rows.push({ id: `${id}_${viewport}_${theme}`, screen: id, title, viewport, theme, rag: 'NOT-RUN', why: ['an earlier wizard step failed'] }); res.save(); return; }
  const m = mark(log); const b0 = ctx.bodies.length;
  const rid = `${id}_${viewport}_${theme}`;
  const r = { id: rid, screen: id, title, viewport, theme };
  const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${rid}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  r.layout = await layout(page, ctx).catch((e) => ({ error: e.message.slice(0, 100) }));
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  const why = [];
  if (r.error) why.push('step error');
  if (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) why.push('console/page error or 4xx/5xx');
  if (r.layout.overflowX) why.push(`horizontal overflow ${r.layout.scrollWidth}>${r.layout.vw}`);
  if (r.layout.themeOk === false) why.push(`theme not applied (bg ${r.layout.bg})`);
  if (r.layout.clipped?.length) why.push(`clipped buttons: ${r.layout.clipped.join('; ')}`);
  if (r.layout.error) why.push('layout check failed');
  r.rag = why.length ? 'FAIL' : (r.rag || 'PASS');
  if (opts.wiz && r.error) ctx.wizBroken = true;
  if (why.length) r.why = why;
  res.rows.push(r); res.save();
  note(`${r.rag} ${rid} ${why.join(' | ')}`);
  return r;
}

async function screens(ctx) {
  const { page } = ctx;
  await row(ctx, 'home', 'Home page', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await visible(page.getByRole('button', { name: 'Get Started' }));
  });
  await row(ctx, 'getstarted', 'Get Started opens the Start page', async () => {
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await visible(page.getByRole('button', { name: 'Start New Discovery' }));
  });
  const next = async () => {
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000); // domains grouping can take minutes
    await b.click(); await settle(page, 2500);
  };
  await row(ctx, 'w01_start', 'Wizard: Start step', async () => {
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('C47 bakery walk');
    await visible(page.locator('[data-wiz-step=start]'));
  }, { wiz: true });
  await row(ctx, 'w02_path', 'Wizard: Path step', async () => { await next(); await page.locator('[data-wiz-path=discover]').click(); await visible(page.locator('[data-wiz-step=path]')); }, { wiz: true });
  await row(ctx, 'w03_data', 'Wizard: Data step, pick the 3 scratch tables', async () => {
    await next(); await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByRole('button', { name: `Expand ${TABLES[0].split('.')[0]}`, exact: true }).click({ timeout: 90000 }); await settle(page, 3000);
    await page.getByRole('button', { name: schemaExpandName(...TABLES[0].split('.').slice(0, 2)), exact: true }).click({ timeout: 120000 }); await settle(page, 3000);
    for (const t of TABLES) await page.getByRole('checkbox', { name: t, exact: true }).check();
    await settle(page, 3000);
    if (!(await text(page)).includes('3')) throw new Error('selection bar missing');
  }, { wiz: true });
  await row(ctx, 'w04_classify', 'Wizard: Classify step', async () => { await next(); await visible(page.locator('[data-wiz-step=tree]')); await page.waitForTimeout(4000); }, { wiz: true });
  await row(ctx, 'w05_links', 'Wizard: Links step', async () => { await next(); await visible(page.locator('[data-wiz-step=links]')); }, { wiz: true });
  await row(ctx, 'w06_filters', 'Wizard: Filters step', async () => { await next(); await visible(page.locator('[data-wiz-step=filters]')); }, { wiz: true });
  await row(ctx, 'w07_domains', 'Wizard: Domains step (waits for grouping)', async () => {
    await next(); await visible(page.locator('[data-wiz-step=domains]'));
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000);
    if (await b.isDisabled()) throw new Error('domains grouping never finished (10 min)');
  }, { settle: 3000, wiz: true });
  await row(ctx, 'w08_review', 'Wizard: Review step, final launch NOT pressed', async () => {
    await next(); await visible(page.locator('[data-wiz-step=review]')); await page.waitForTimeout(5000);
    await visible(page.locator('[data-wiz-start]')); // present, never clicked
  }, { settle: 2000, wiz: true });
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
  // run monitor + review of the finished Discover session, read-only
  await row(ctx, 'monitor', `Run monitor of session ${session}`, async () => {
    await page.goto(`${APP}/#/monitor/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await visible(page.getByRole('button', { name: 'Open in Review' }), 30000);
    const done = /Completed/.test(await text(page));
    return done ? {} : { rag: 'AMBER', note: 'run not showing Completed' };
  });
  let uc = '';
  await row(ctx, 'review_list', 'Review: use case list', async () => {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await visible(page.getByRole('checkbox', { name: UC_SELECT }), 60000);
    const t = await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, '')));
    uc = t.find((x) => !/^all\b/i.test(x)); return { count: t.length, uc };
  });
  await row(ctx, 'review_detail', 'Review: use case detail (read-only)', async () => {
    await page.getByText(uc, { exact: true }).locator('visible=true').first().click(); await settle(page, 3000);
    return { uc };
  });
  await page.keyboard.press('Escape').catch(() => {});
}

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme }); // new context per cell
  ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  try { await screens(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
