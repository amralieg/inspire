// REQ-472 parts a, b, d, e, f on the Review page and the Calculate value dialog (part c is walked by walkfix472.mjs).
// Usage: --session ID --expect index-HASH.js. Rows REQ-472a|b|d|e|f per viewport, one screenshot each: shots/REQ-472<part>_<viewport>.png.
//  (e) the dialog title reads "Calculating Value at Stake for <name>" (the use case's own name)
//  (d) the Kinds page (an Include box per kind of value) comes before every amount page: it is the first page or follows only the Data page
//  (a) the Kinds page shows "Likely value (AI)" and the case-plan answer carries review.anchor (low/high/typical) from the model call that runs before the plan
//  (b) the anchor's high is at most 1% of its business revenue estimate and the plan's likely value never passes the anchor high
//  (f) the Value filter on the use case list: calculated + not calculated = all, with the option labels
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'REQ-472abdef' });
const browser = await launch();
const dlg = (p) => p.locator('[role=dialog]');
const UC = /^Select (?!all$)/;
const count = (p) => p.getByRole('checkbox', { name: UC }).count();
async function listAll(page) {
  await page.getByText(/^Show all \d+/).first().click().catch(() => {}); await settle(page, 2500);
  const seen = new Set();
  for (let k = 0; k < 40; k++) {
    for (const t of await page.getByRole('checkbox', { name: UC }).evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')))) seen.add(t);
    await page.mouse.wheel(0, 700); await page.waitForTimeout(350);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  return seen.size;
}
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  const plans = [];
  page.on('response', async (r) => { try { if (/\/api\/inspire\/value\/case-plan/.test(r.url()) && r.ok()) plans.push(await r.json()); } catch {} });
  const rows = {};
  const base = (part) => (rows[part] = { id: `REQ-472${part}`, viewport, rag: 'FAIL', clicks: [] });
  const fin = async (part, m) => { const r = rows[part]; await page.screenshot({ path: `${a.out}/shots/REQ-472${part}_${viewport}.png` }).catch(() => {}); Object.assign(r, since(ctx.log, m)); res.rows.push(r); res.save(); };
  const ms = { a: mark(ctx.log) };
  try {
    const html = await (await ctx.context.request.get(APP + '/')).text();
    const served = [...new Set(html.match(/assets\/[A-Za-z0-9_.-]+\.js/g) || [])];
    const hashMatch = !!a.expect && served.some((s) => s.includes(String(a.expect)));
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.getByRole('checkbox', { name: UC }).first().waitFor({ timeout: 90000 }); await settle(page, 3000);
    // (f) first: the list
    const mf = mark(ctx.log); const f = base('f'); f.servedAssets = served; f.hashMatch = hashMatch;
    // REQ-510 L5: the Value filter sits behind the Advanced (More filters) button
    const adv = page.getByRole('button', { name: /^Advanced/ }).first();
    if ((await adv.getAttribute('aria-expanded').catch(() => 'true')) === 'false') { await adv.click(); await settle(page, 800); f.clicks.push('Advanced'); }
    const sel = page.getByRole('combobox', { name: 'Value', exact: true }).first();
    const opts = await sel.locator('option').allInnerTexts().catch(() => []); f.options = opts;
    const n = {};
    for (const v of ['all', 'calculated', 'not_calculated']) {
      await sel.selectOption(v).catch(() => {}); await settle(page, 1500); f.clicks.push(`Value filter = ${v}`);
      n[v] = (await page.getByText(/^Show all \d+/).count()) ? await listAll(page) : await count(page);
    }
    await sel.selectOption('all').catch(() => {});
    f.counts = n;
    f.rag = opts.length === 3 && n.calculated + n.not_calculated === n.all && n.all > 0 ? 'PASS' : 'FAIL';
    await fin('f', mf);
    // open the dialog on the first row that offers a value button
    const btn = page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first();
    const title = await btn.evaluate((b) => { let e = b; while (e && !e.querySelector('input[type=checkbox][aria-label^="Select "]')) e = e.parentElement; return e ? e.querySelector('input[type=checkbox][aria-label^="Select "]').getAttribute('aria-label').replace(/^Select /, '') : ''; });
    const me = mark(ctx.log); const e = base('e'); const d = base('d'); const b = base('b'); const A = base('a');
    await btn.click(); await dlg(page).waitFor({ timeout: 30000 }); e.clicks.push(`Calculate/Edit value on "${title}"`);
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); e.clicks.push('Recalculate'); await page.waitForTimeout(3000); }
    const h = (await dlg(page).locator('#calculate-value-title').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    e.title = h; e.useCase = title;
    e.rag = /^Calculating Value at Stake for .+/.test(h) && h.includes(title.slice(0, 20)) ? 'PASS' : 'FAIL';
    await fin('e', me);
    // pages in order
    const order = []; const md = mark(ctx.log);
    let kinds = false;
    for (let k = 0; k < 10; k++) {
      const pg = await dlg(page).locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null);
      order.push(pg || '?');
      if (pg === 'kinds') { kinds = true; break; }
      if (pg === 'scope:choice') await dlg(page).locator('[data-scope-choice=all]').first().click().catch(() => {});
      const next = dlg(page).getByRole('button', { name: /^Next/ }).first();
      for (let w = 0; w < 60 && (await next.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      await next.click(); d.clicks.push('Next'); await page.waitForTimeout(2500);
    }
    d.order = order; d.includeBoxes = await dlg(page).getByRole('checkbox', { name: /^Include / }).count();
    d.rag = kinds && order.slice(0, -1).every((x) => /^(data|scope:)/.test(x)) && d.includeBoxes > 0 ? 'PASS' : 'FAIL';
    await fin('d', md);
    // (a) and (b) on the Kinds page and the plan answer
    const ma = ms.a; const likely = await dlg(page).locator('[data-likely-value]').first().innerText().catch(() => '');
    const plan = (plans.at(-1) || {}).plan || plans.at(-1) || {}; const an = (plan.review || {}).anchor || null;
    A.likelyLine = likely; A.anchor = an && { low: an.low, high: an.high, typical: an.typical, reason: String(an.reason || '').slice(0, 160) }; A.plansSeen = plans.length;
    A.rag = /Likely value \(AI\)/.test(likely) && an && an.typical > 0 && an.high >= an.low ? 'PASS' : 'FAIL';
    await fin('a', ma);
    const mb = mark(ctx.log); const rev = Number(an?.business_revenue_estimate ?? plan.business_revenue ?? 0); const lv = Number(plan.likely_value?.amount ?? 0);
    b.revenueEstimate = rev || null; b.anchorHigh = an?.high ?? null; b.likelyValue = lv || null;
    b.rag = an && rev > 0 && an.high <= rev * 0.01 * 1.0001 && lv <= an.high * 1.0001 ? 'PASS' : 'FAIL';
    if (!(rev > 0)) b.note = 'no business revenue estimate in the answer: the cap was not exercised';
    await fin('b', mb);
  } catch (err) {
    for (const p of ['a', 'b', 'd', 'e', 'f']) if (!res.rows.some((r) => r.id === `REQ-472${p}` && r.viewport === viewport)) { const r = rows[p] || { id: `REQ-472${p}`, viewport, clicks: [] }; r.rag = 'FAIL'; r.error = String(err.message).split('\n')[0].slice(0, 300); await page.screenshot({ path: `${a.out}/shots/REQ-472${p}_${viewport}.png` }).catch(() => {}); res.rows.push(r); }
    res.save();
  }
  await ctx.context.close();
}
await browser.close();
