// wb62r6: REQ-330 (Genie answer: headers match values, one table, no internal wording) and REQ-214 (vibe bar chart + filter served) on the built MVP App (WALK_APP = the MVP App), customers by region.
// Usage: --rows 330,214 --regions East=50,North=50,South=50,West=50 [--vp desktop|laptop]. Expected counts come from SQL, passed in.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const rows = String(a.rows || '330,214').split(',');
const expected = Object.fromEntries(String(a.regions || '').split(',').filter(Boolean).map((p) => p.split('=')));
const res = results(a.out, { walk: 'wb62rows' }); res.meta = { texts: {} };
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const input = (page) => page.getByPlaceholder(/Ask about the data/i).first();
const bodyText = async (page) => (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
async function ask(page, q) {
  const before = await bodyText(page);
  await input(page).fill(q); await input(page).press('Enter');
  const t0 = Date.now(); let last = ''; let stable = 0;
  while (Date.now() - t0 < 180000) {
    await page.waitForTimeout(2500);
    const t = await bodyText(page);
    if (t !== before && t === last) stable += 2.5; else stable = 0;
    last = t; if (stable >= 10) break;
  }
  return bodyText(page);
}
const tablesOf = (page) => page.evaluate(() => [...document.querySelectorAll('table')].map((t) => ({ heads: [...t.querySelectorAll('th')].map((h) => h.innerText.trim()), rows: [...t.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td')].map((c) => c.innerText.trim())) })));
async function openGenie(page, meta) {
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  meta.rootHead = (await bodyText(page)).slice(0, 400); meta.url0 = page.url();
  if (!(await input(page).count())) { await page.getByRole('button', { name: /Genie|Ask/ }).first().click().catch(() => {}); await settle(page, 3000); }
  if (!(await input(page).count())) await page.getByRole('link', { name: /Genie|Ask/ }).first().click().catch(() => {});
  await settle(page, 3000); meta.url1 = page.url(); meta.hasInput = await input(page).count();
}
for (const viewport of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const finish = async (id, title, m, r) => {
    r.id = `REQ-${id}_${viewport}`; r.title = title; r.viewport = viewport; r.shot = `shots/REQ-${id}_${viewport}_light.png`;
    await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    if (r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) r.rag = 'FAIL';
    res.rows.push(r); res.save(); note(`${r.rag} ${r.id} ${r.cause || r.error || ''} bad=${r.badResponses.join(',')}`);
  };
  if (rows.includes('330')) {
    const m = mark(log); const r = { rag: 'PASS' };
    try {
      await openGenie(page, r);
      if (!r.hasInput) throw new Error(`no Genie input on the MVP App (url ${r.url1})`);
      const tail = await ask(page, 'How many customers are in each region? Show the region and the customer count as a table');
      res.meta.texts[`330_${viewport}`] = tail.slice(-1800);
      const tables = await tablesOf(page); r.tables = tables.slice(-3);
      const fails = []; const last = tables[tables.length - 1];
      if (!last) fails.push('no table in the answer');
      else {
        if (last.rows.some((x) => x.length !== last.heads.length)) fails.push(`header count ${last.heads.length} differs from cell count`);
        if (!/region/i.test(last.heads[0] || '')) fails.push(`first header "${last.heads[0]}" is not region`);
        for (const [reg, n] of Object.entries(expected)) { const row = last.rows.find((x) => x[0]?.toLowerCase() === reg.toLowerCase()); if (!row) fails.push(`no row for ${reg}`); else if (String(row[1]).replace(/,/g, '') !== n) fails.push(`${reg} shows ${row[1]}, SQL says ${n}`); }
        if (tables.filter((t) => t.heads.join() === last.heads.join()).length !== 1) fails.push('the same table appears more than once');
      }
      if (/Asked Genie:/i.test(tail)) fails.push('internal wording "Asked Genie:" present');
      if (await page.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('table').forEach((t) => t.remove()); return /\t/.test(c.innerText || c.textContent); })) fails.push('raw tab-separated dump outside the table');
      if (fails.length) { r.rag = 'FAIL'; r.cause = fails.join('; '); }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await finish('330', 'Genie answer headers match values, one table, no internal wording', m, r);
  }
  if (rows.includes('214')) {
    const m = mark(log); const r = { rag: 'PASS' };
    try {
      await openGenie(page, r);
      if (!r.hasInput) throw new Error(`no Genie input on the MVP App (url ${r.url1})`);
      const o = await ask(page, 'Add a bar chart of customer count by region, and a filter on region');
      res.meta.texts[`214_${viewport}`] = o.slice(-1800);
      await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded' }); await settle(page, 8000);
      r.chart = await page.locator('svg.recharts-surface, .recharts-bar, canvas, svg rect').count();
      r.filter = await page.locator('select, [role=combobox], [aria-label*=ilter i]').count();
      r.bodyTail = (await bodyText(page)).slice(0, 700);
      if (!r.chart || !r.filter) { r.rag = 'FAIL'; r.cause = `bar chart elements=${r.chart}, filter controls=${r.filter} after the vibe ask`; }
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await finish('214', 'A vibe asking a bar chart and a filter is served', m, r);
  }
  await page.close();
}
await browser.close();
