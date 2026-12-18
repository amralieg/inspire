// wkc5: read-only walk of the Review page and the Start/runs value panel of an installed App at both viewports.
// Usage: --session ID --expect index-HASH.js. Records facts per viewport (titles, values, badges, totals, value API reply); verdicts are judged from results.json.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'wkc5' });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  const m = mark(ctx.log);
  const row = { id: 'WKC5', viewport };
  try {
    const html = await (await ctx.context.request.get(APP + '/')).text();
    row.servedAssets = [...new Set(html.match(/assets\/[A-Za-z0-9_.-]+\.js/g) || [])];
    row.hashMatch = !!a.expect && row.servedAssets.some((s) => s.includes(String(a.expect)));
    row.totals = [];
    page.on('response', async (r) => { if (/\/api\/inspire\/value\/totals/.test(r.url())) { const u = new URL(r.url()); row.totals.push({ q: u.searchParams.has('session_id') ? 'run' : 'all', status: r.status(), body: (await r.text().catch(() => '')).slice(0, 14000) }); } });
    // Review page: scroll the virtual list fully, collect rows
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 5000);
    await page.screenshot({ path: `${a.out}/shots/REVIEW_top_${viewport}.png` });
    await page.getByText(/^Show all \d+/).first().click().catch(() => {}); await settle(page, 3000);
    row.whyText = await (async () => { const w = page.getByRole('link', { name: /^Why\?/ }).or(page.getByRole('button', { name: /^Why\?/ })).first(); if (!(await w.count())) return 'no Why control'; await w.click().catch(() => {}); await page.waitForTimeout(1500); const t = (await page.locator('[role=dialog], [role=tooltip], [data-value-count-notes]').allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ').slice(0, 2500); await page.screenshot({ path: `${a.out}/shots/WHY_${viewport}.png` }); await page.keyboard.press('Escape'); return t; })();
    const seen = new Map();
    for (let k = 0; k < 60; k++) {
      const got = await page.evaluate(() => [...document.querySelectorAll('input[type=checkbox][aria-label^="Select "]')].map((c) => {
        let e = c; for (let i = 0; i < 6 && e && !/REVIEWED|Per year/.test(e.innerText || ''); i++) e = e.parentElement;
        return { t: c.getAttribute('aria-label').replace(/^Select /, ''), x: ((e && e.innerText) || '').replace(/\s+/g, ' ').slice(0, 700) };
      }));
      for (const g of got) if (!seen.has(g.t)) seen.set(g.t, g.x);
      await page.mouse.wheel(0, 700); await page.waitForTimeout(500);
    }
    row.useCases = [...seen].map(([t, x]) => ({ t, x }));
    await page.evaluate(() => window.scrollTo(0, 0));
    row.reviewHeader = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 1500);
    // value dialog of the first use case row with an Edit value button
    const btn = page.getByRole('button', { name: /Edit value|Calculate value/ }).first();
    if (await btn.count()) { await btn.click(); await page.waitForTimeout(2500); row.dialog = (await page.locator('[role=dialog]').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 3000); await page.screenshot({ path: `${a.out}/shots/DIALOG_${viewport}.png` }); await page.keyboard.press('Escape'); }
    // Run summary panel on Review ("Open" in the value bar)
    const open = page.getByRole('button', { name: /^Open$/ }).first();
    await page.mouse.wheel(0, -20000); await page.waitForTimeout(800);
    if (await open.count()) { await open.click(); await page.waitForTimeout(2500); row.runPanel = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 2500); await page.screenshot({ path: `${a.out}/shots/RUNPANEL_${viewport}.png` }); }
    // Start/runs page with the all-runs panel
    for (const h of ['#/start', '#/runs']) {
      await page.goto(`${APP}/${h}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
      const open2 = page.getByRole('button', { name: /value/i }).first();
      row[`page_${h.slice(2)}`] = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 2500);
      row[`allpanel_${h.slice(2)}`] = await page.locator('[data-value-all-panel]').count();
      if (!row[`allpanel_${h.slice(2)}`] && await open2.count()) { await open2.click().catch(() => {}); await page.waitForTimeout(2500); row[`allpanel_${h.slice(2)}`] = await page.locator('[data-value-all-panel]').count(); }
      if (row[`allpanel_${h.slice(2)}`]) row[`allText_${h.slice(2)}`] = (await page.locator('[data-value-all-panel]').innerText()).replace(/\s+/g, ' ');
      await page.screenshot({ path: `${a.out}/shots/ALLRUNS_${h.slice(2)}_${viewport}.png` });
    }
  } catch (e) { row.error = String(e.message).split('\n')[0].slice(0, 300); }
  Object.assign(row, since(ctx.log, m));
  res.rows.push(row); res.save();
  await ctx.context.close();
}
await browser.close();
