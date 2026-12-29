// c130b7: read-only UI row walk (REQ-1536, 1543, 1544, 1546, 1550, 1551) of a finished run, desktop 1440x900 and laptop 1280x800, light theme.
// Args: --session <id>. One row per REQ id and viewport; shots/<REQ>_<viewport>.png; PASS only with no console/page error and no 4xx/5xx.
import { args, launch, openContext, settle, results, mark, since, APP, VIEWPORTS, currentToken } from './walklib.mjs';

const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'c130b7', session });
const browser = await launch();
const body = (p) => p.locator('body').innerText();
const go = async (p, hash) => { await p.goto(`${APP}/#/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(p, 4000); };

async function row(ctx, id, title, fn) {
  const { page, log, viewport } = ctx; const m = mark(log); const r = { id: `${id}_${viewport}`, req: id, title, viewport };
  const fails = [];
  try { Object.assign(r, (await fn(fails)) || {}); } catch (e) { fails.push('step error: ' + String(e.message).split('\n')[0].slice(0, 250)); }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  if (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) fails.push('console/page error or 4xx/5xx');
  r.url = page.url().replace(APP, ''); r.rag = fails.length ? 'FAIL' : 'PASS'; if (fails.length) r.why = fails;
  res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} ${fails.join(' | ')}`);
}

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' }); const { page } = ctx;
  const vh = viewport === 'desktop' ? 900 : 800;
  await go(page, 'home');
  const hash = await page.evaluate(() => { const s = document.querySelector('script[type=module][src*="/assets/index-"]'); return s ? s.getAttribute('src') : ''; });
  res.assetHash = hash; res.save();
  await row(ctx, 'REQ-1536', 'theme toggle flips html and background, survives reload', async (f) => {
    // walklib's openContext re-seeds localStorage on every load, which would hide the saved choice: this row uses a plain context.
    const plain = await browser.newContext({ viewport: VIEWPORTS[viewport], colorScheme: 'light', extraHTTPHeaders: { Authorization: `Bearer ${currentToken()}` } });
    const page = await plain.newPage();
    await go(page, `review/${session}`);
    const read = () => page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), bg: getComputedStyle(document.body).backgroundColor }));
    const l = await read();
    const tog = page.locator('button[aria-label*="theme" i], button[aria-label*="dark" i], button[aria-label*="light" i], button[title*="theme" i], button[title*="mode" i]').first();
    if (!(await tog.count())) { f.push('no theme toggle button found'); return { before: l }; }
    await tog.click(); await page.waitForTimeout(600); const d = await read();
    if (d.dark === l.dark || d.bg === l.bg) f.push(`toggle did not flip: ${JSON.stringify([l, d])}`);
    await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 3000); const r2 = await read();
    if (r2.dark !== d.dark) f.push('reload lost the theme');
    await page.screenshot({ path: `${out}/shots/REQ-1536_dark_${viewport}.png` }).catch(() => {});
    await plain.close();
    return { before: l, after: d, reloaded: r2 };
  });
  await row(ctx, 'REQ-1543', 'monitor: run name is the heading, in view', async (f) => {
    await go(page, `monitor/${session}`);
    const hs = await page.locator('h1').allInnerTexts(); const box = await page.locator('h1').first().boundingBox().catch(() => null);
    if (hs.length !== 1) f.push(`h1 count ${hs.length}: ${JSON.stringify(hs)}`);
    if (!hs[0] || /^Monitor$/i.test(hs[0].trim())) f.push(`heading is not a run name: ${JSON.stringify(hs)}`);
    if (!box || box.y < 0 || box.y + box.height > vh) f.push(`heading not in view ${JSON.stringify(box)}`);
    return { h1: hs };
  });
  await row(ctx, 'REQ-1546', 'monitor: no More menu, items are visible buttons', async (f) => {
    await go(page, `monitor/${session}`);
    const more = await page.getByRole('button', { name: /^more\b/i }).count(); const names = await page.locator('button').allInnerTexts();
    if (more) f.push('a More button exists');
    const acts = await page.locator('[data-monitor-action]').count(); if (!acts) f.push('no visible action buttons');
    return { buttons: names.map((s) => s.trim()).filter(Boolean).slice(0, 20) };
  });
  await row(ctx, 'REQ-1550', 'review: Use cases / Overview / Value Map tabs on the run-name row', async (f) => {
    await go(page, `review/${session}`);
    const tabs = page.locator('nav[aria-label="Results sections"] [data-results-nav-item]'); const t = (await tabs.allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim().replace(/ \d+$/, ''));
    if (JSON.stringify(t) !== JSON.stringify(['Use cases', 'Overview', 'Value Map'])) f.push(`tabs ${JSON.stringify(t)}`);
    const tb = await tabs.first().boundingBox().catch(() => null); const hb = await page.locator('[data-run-heading] h2').first().boundingBox().catch(() => null);
    const runName = await page.locator('[data-run-heading] h2').first().innerText().catch(() => '');
    if (!tb || !hb || !(tb.y < hb.y + hb.height && tb.y + tb.height > hb.y)) f.push(`tab row not on name row ${JSON.stringify([tb, hb])}`);
    return { tabs: t, runName };
  });
  await row(ctx, 'REQ-1551', 'review: Value Map tab shows the chart, Overview does not', async (f) => {
    await go(page, `review/${session}`);
    await page.locator('[data-results-nav-item]').filter({ hasText: /^Overview/ }).first().click(); await settle(page, 2500);
    const ov = (await body(page)).includes('Value Map') && (await page.locator('[data-value-map], svg[aria-label*="value map" i]').count()) > 0;
    await page.locator('[data-results-nav-item]').filter({ hasText: /^Value Map/ }).first().click(); await settle(page, 3000);
    const vm = await page.locator('[data-value-map], svg[aria-label*="value map" i], canvas').count();
    if (!vm) f.push('no value map chart on the Value Map tab'); if (ov) f.push('Overview still shows a value map chart');
    if (!/view=valuemap/.test(page.url())) f.push('url lacks view=valuemap');
    return { chartOnOverview: ov, chartOnTab: vm };
  });
  await row(ctx, 'REQ-1544', 'Strategy Docs everywhere, no Generate Docs', async (f) => {
    const seen = {};
    for (const h of ['home', `monitor/${session}`, `review/${session}`]) { await go(page, h); const t = await body(page); seen[h.split('/')[0]] = { gen: /Generate Docs/i.test(t), strat: /Strategy Docs/.test(t) }; if (seen[h.split('/')[0]].gen) f.push(`Generate Docs on ${h}`); }
    if (!seen.review.strat) f.push('Strategy Docs not on review');
    return { seen };
  });
  await ctx.context.close();
}
await browser.close(); res.save();
