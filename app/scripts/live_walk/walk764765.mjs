// REQ-764, REQ-765 live walk of the Match path. Phases:
//   --phase start --tables c.s.t1,c.s.t2   wizard Match path to Start; prints the session; then watches the Monitor tiles (order and colour).
//   --phase review --session ID            Review tab of that Match run: the "go/inspire match score" label and a 0-10 score.
// Rows (one screenshot each, named <row>_<viewport>.png): M764_tiles (one tile per typed use case, status colours, order green, blue, yellow, red),
// M765_score (match score label and 0-10 on the Review tab). Console errors and 4xx/5xx are read per row; nothing is filtered.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { tickTables } from './walkpick.mjs';

const a = args();
const phase = a.phase || 'start';
const res = results(a.out, { walk: `walk764765-${phase}`, phase, session: a.session || '' });
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
const CASES = [
  'Revenue by customer tier: total order value per customer tier and region',
  'Product margin: unit price against unit cost by product category',
  'Payment method mix: share of amounts paid by each payment method',
  'Predict aircraft engine failure: vibration sensor readings per flight',
  'Discount effect by channel: discount amount against order total by sales channel',
];
const RANK = { matched: 0, 'partly matched': 1, matching: 2, waiting: 2, 'not matched': 3 };
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const browser = await launch();
const meta = {};
const text = (p) => p.locator('body').innerText();

async function row(ctx, id, title, fn) {
  const { page, log, viewport } = ctx;
  const m = mark(log);
  const r = { id, title, viewport };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1000);
  r.shot = `shots/${id}_${viewport}.png`;
  await page.screenshot({ path: `${a.out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport} ${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}

const tiles = (page) => page.locator('[data-match-box]').evaluateAll((l) => l.map((e) => ({ no: e.getAttribute('data-match-box'), status: e.querySelector('[data-match-status]')?.getAttribute('data-match-status') || '' })));

async function startRun(ctx) {
  const { page } = ctx;
  await row(ctx, 'M764_start', 'Wizard Match path to Start', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    meta.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    writeFileSync(`${a.out}/served_assets.txt`, meta.assets.join('\n'));
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Match walk');
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.waitFor({ state: 'visible', timeout: 30000 }); for (let k = 0; k < 60 && await b.isDisabled(); k++) await page.waitForTimeout(2000); await b.click(); await settle(page, 2500); };
    await next();
    await page.locator('[data-wiz-path=match]').click();
    await next();
    await page.locator('[data-wiz-step=usecases]').waitFor({ timeout: 20000 });
    await page.getByLabel('Your use cases', { exact: true }).fill(CASES.join('\n')); await settle(page, 1000);
    if (!/5 use cases read/.test(await text(page))) throw new Error('use case count line is not "5 use cases read"');
    await next();
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 20000 });
    const [c, s] = [CAT, SCH];
    await page.getByRole('button', { name: `Expand ${c}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${c}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${s}$`) }).click(); await settle(page, 3000);
    await tickTables(page, TABLES, a.unreadable); await settle(page, 2000);
    for (let k = 0; k < 8 && !(await page.locator('[data-wiz-step=matchReview]').count()); k++) await next();
    await page.locator('[data-wiz-step=matchReview]').waitFor({ timeout: 20000 });
    const t = await text(page);
    if (!CASES.every((u) => t.includes(u.split(':')[0]))) throw new Error('Review and start does not list all 5 typed use cases');
  });
  await row(ctx, 'M764_launch', 'Start launches the Match run', async () => {
    await page.locator('[data-wiz-start]').click();
    for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
    const m = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
    if (!m) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')}`);
    meta.session = m[1]; meta.run = m[2] || null; note(`LAUNCHED session=${meta.session} run=${meta.run}`);
  });
}

async function watchTiles(ctx, maxSeconds) {
  const { page } = ctx;
  await row(ctx, 'M764_tiles', 'Monitor: one tile per typed use case, coloured and ordered green, blue, yellow, red', async () => {
    await page.locator('[data-match-boxes]').waitFor({ timeout: 240000 });
    const snaps = []; let bad = '';
    const t0 = Date.now();
    while (Date.now() - t0 < maxSeconds * 1000) {
      const t = await tiles(page);
      const ranks = t.map((x) => RANK[x.status] ?? 9);
      snaps.push(`${Math.round((Date.now() - t0) / 1000)}s ${t.map((x) => `${x.no}:${x.status}`).join(' ')}`);
      if (t.length !== CASES.length) bad = `tile count ${t.length}, typed ${CASES.length}`;
      else if (ranks.some((r, i) => i && r < ranks[i - 1])) bad = `tiles out of order: ${t.map((x) => x.status).join(', ')}`;
      if (bad || t.every((x) => ['matched', 'partly matched', 'not matched'].includes(x.status))) break;
      await page.waitForTimeout(10000);
    }
    writeFileSync(`${a.out}/tile_snaps_${ctx.viewport}.txt`, snaps.join('\n'));
    const last = await tiles(page);
    const done = last.every((x) => ['matched', 'partly matched', 'not matched'].includes(x.status));
    meta.lastTiles = last;
    if (bad) throw new Error(bad);
    return { tiles: last, finished: done, rag: done ? 'PASS' : 'AMBER' };
  });
}

async function review(ctx) {
  const { page } = ctx;
  await row(ctx, 'M765_score', 'Review tab: go/inspire match score, 0 to 10', async () => {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    await page.locator('[data-score-box]').first().waitFor({ timeout: 60000 });
    const t = await text(page);
    if (!/go\/inspire match score/i.test(t)) throw new Error('the label "go/inspire match score" is not on the Review tab');
    const vals = await page.locator('[data-score-box] span.font-extrabold').allInnerTexts();
    const nums = vals.map(Number);
    meta.scores = nums;
    if (!nums.length || nums.some((n) => !(n >= 0 && n <= 10))) throw new Error(`scores not 0-10: ${vals.join(',')}`);
    return { scores: nums, usecaseRows: (await page.getByRole('checkbox', { name: /^Select / }).count()) };
  });
}

const cells = a.vp ? [a.vp] : ['desktop', 'laptop'];
for (const viewport of cells) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  ctx.viewport = viewport;
  try {
    if (phase === 'start') {
      if (viewport === cells[0]) { await startRun(ctx); if (meta.session) await watchTiles(ctx, Number(a.watch || 900)); }
      else { await ctx.page.goto(`${APP}/#/monitor/${a.session}`, { waitUntil: 'domcontentloaded' }); await settle(ctx.page, 5000); await watchTiles(ctx, 60); }
    } else await review(ctx);
  } catch (e) { note(`cell ${viewport} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
