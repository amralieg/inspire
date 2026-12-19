// wkmvp2sr13: walk REQ-269 (dated Ask matches the source count), REQ-330 (answer table headers match values, one table, no internal prompt text) and REQ-214 (vibe adds a bar chart and a filter) on the built MVP App (WALK_APP = the delivered MVP App).
// Usage: --rows 269,330,214 [--vp desktop|laptop]; expected values come from fixture counts passed as --n-week 119 --from 2026-09-01 --to 2026-09-07 --pm-count 1000 Optional --q <question> (default asks about orders; a trips fixture needs its own noun) and --uc <page id> (default ai001uc011; the delivered MVP of a fixture session uses its own, e.g. ai009uc003).
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const rows = String(a.rows || '269,330,214').split(',');
const res = results(a.out, { walk: 'mvpapp-reqs' });
res.meta = { texts: {} };
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const input = (page) => page.getByPlaceholder('Ask about the data in this use case').first();
const bodyText = async (page) => (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
// Send one ask and wait until the page text stops changing for 10 s (max 3 min).
async function ask(page, q) {
  const before = await bodyText(page);
  await input(page).fill(q); await input(page).press('Enter');
  const t0 = Date.now(); let last = ''; let stable = 0;
  while (Date.now() - t0 < 180000) {
    await page.waitForTimeout(2500);
    const t = await bodyText(page);
    if (t !== before && t === last) stable += 2.5; else stable = 0;
    last = t;
    if (stable >= 10) break;
  }
  const after = await bodyText(page);
  return { before, after, added: after.startsWith(before.slice(0, 200)) ? after.slice(before.length > 400 ? 0 : 0) : after };
}
async function tablesOf(page) {
  return page.evaluate(() => [...document.querySelectorAll('table')].map((t) => ({ heads: [...t.querySelectorAll('th')].map((h) => h.innerText.trim()), rows: [...t.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td')].map((c) => c.innerText.trim())) })));
}
for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  await page.goto(`${APP}/#/${a.uc || 'ai001uc011'}/genie`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await settle(page, 6000);
  const finish = async (id, title, m, r) => {
    r.id = `REQ-${id}_${viewport}`; r.title = title; r.viewport = viewport;
    r.shot = `shots/REQ-${id}_${viewport}_light.png`;
    await page.screenshot({ path: `${a.out}/${r.shot}`, fullPage: false }).catch(() => {});
    Object.assign(r, since(log, m));
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.error || dirty ? 'FAIL' : r.rag;
    res.rows.push(r); res.save(); note(`${r.rag} ${r.id} ${r.cause || ''} err=${r.consoleErrors.length} bad=${r.badResponses.join(',')}`);
  };
  if (rows.includes('269')) {
    const m = mark(log); const r = { rag: 'PASS' };
    try {
      const q = a.q || `How many orders were placed from ${a.from} to ${a.to}?`;
      const o = await ask(page, q);
      res.meta.texts[`269_${viewport}`] = o.after.slice(-1500);
      const tail = o.after.slice(-1500);
      r.asked = q; r.answerTail = tail.slice(-500);
      if (new RegExp(`\\b${a['n-week']}\\b`).test(tail)) { r.rag = 'PASS'; r.matched = a['n-week']; }
      else { r.rag = 'FAIL'; r.cause = `answer does not contain the source count ${a['n-week']} for ${a.from}..${a.to}`; }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await finish('269', 'Dated Genie Ask matches the source count', m, r);
  }
  if (rows.includes('330')) {
    const m = mark(log); const r = { rag: 'PASS' };
    try {
      const q = 'Show the number of orders and total amount by payment method as a table';
      const o = await ask(page, q);
      const tail = o.after;
      res.meta.texts[`330_${viewport}`] = tail.slice(-1800);
      const tables = await tablesOf(page); r.tables = tables.slice(-3);
      const fails = [];
      const last = tables[tables.length - 1];
      if (!last) fails.push('no table in the answer');
      else {
        if (last.heads.length && last.rows.some((x) => x.length !== last.heads.length)) fails.push(`header count ${last.heads.length} differs from cell count`);
        const pmCol = last.rows.map((x) => x[0]?.toLowerCase());
        for (const pmv of ['card', 'cash', 'online']) if (!pmCol.includes(pmv)) fails.push(`first column lacks ${pmv}`);
        if (last.heads[0] && !/payment/i.test(last.heads[0])) fails.push(`first header "${last.heads[0]}" is not the payment method`);
        const nums = last.rows.map((x) => x.slice(1).join(' '));
        const total = last.rows.reduce((n, x) => n + Number(String(x[1]).replace(/,/g, '')), 0);
        if (![3000, Number(a['n-week'])].includes(total)) fails.push(`order counts sum to ${total}, not the source count (3000, or ${a['n-week']} when the earlier dated ask scopes the chat)`);
        if (tables.filter((t) => t.heads.join() === last.heads.join()).length !== 1) fails.push('the same table appears more than once');
      }
      if (tables.slice(-3).filter((t) => t.heads.join() === last?.heads.join()).length > 1 && tables.length > 1 && !/earlier/.test(q)) r.note = 'same header table appears more than once on the page (history)';
      if (/Asked Genie:/i.test(tail.slice(-1800))) fails.push('answer starts with internal wording "Asked Genie:"');
      if (await page.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('table').forEach((t) => t.remove()); return /\t/.test(c.innerText || c.textContent); })) fails.push('raw tab-separated dump present outside the table');
      if (fails.length) { r.rag = 'FAIL'; r.cause = fails.join('; '); }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await finish('330', 'Genie answer table headers match the values, one table, no internal prompt text', m, r);
  }
  if (rows.includes('214')) {
    const m = mark(log); const r = { rag: 'PASS' };
    try {
      await page.goto(`${APP}/#/${a.uc || 'ai001uc011'}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
      const hasInput = await input(page).count();
      r.screenTabInput = hasInput;
      const q = 'Add a bar chart of total amount by payment method, and a filter on payment method';
      if (!hasInput) { await page.getByRole('button', { name: 'Genie' }).first().click(); await settle(page, 3000); }
      const o = await ask(page, q);
      res.meta.texts[`214_${viewport}`] = o.after.slice(-1800);
      await page.goto(`${APP}/#/${a.uc || 'ai001uc011'}`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
      const chart = await page.locator('svg.recharts-surface, .recharts-bar, [role=img], canvas, svg rect').count();
      const filter = await page.locator('select, [role=combobox], input[aria-label*=ilter i], [aria-label*=ilter i]').count();
      r.chart = chart; r.filter = filter; r.bodyTail = (await bodyText(page)).slice(0, 700);
      if (!chart || !filter) { r.rag = 'FAIL'; r.cause = `bar chart elements=${chart}, filter controls=${filter} after the vibe ask`; }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await finish('214', 'A vibe that adds a bar chart and a filter is served', m, r);
  }
  if (rows.includes('331')) {
    const m = mark(log); const r = { rag: 'PASS' };
    try {
      await page.getByRole('button', { name: 'Screen', exact: true }).first().click(); await page.waitForFunction(() => /of \d+ series/.test(document.body.innerText), null, { timeout: 60000 }).catch(() => {}); await settle(page, 3000);
      const t = await bodyText(page); r.bodyHead = t.slice(0, 1500); r.url = page.url();
      // The Work screen counts the groups as series: 3 payment_method groups (card, cash, online) read "of 3 series"; the swapped global grouping would read 1.
      const n = /of (\d+) series/.exec(t); r.seriesCount = n ? Number(n[1]) : null;
      if (r.seriesCount !== 3) { r.rag = 'FAIL'; r.cause = `the built page counts ${r.seriesCount} series, the chosen payment_method grouping has 3 groups`; }
      if (/\ball (records|rows) \(global\)|global grouping|one group/i.test(t)) { r.rag = 'FAIL'; r.cause = 'page reports the swapped global grouping'; }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await finish('331', 'A repair never swaps the chosen grouping (payment_method stays)', m, r);
  }
}
res.save();
await browser.close();
