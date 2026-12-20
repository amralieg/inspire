// c116v4 read-only walk of a finished run: REQ-657 Overview order (executive summary, then figure tiles and value map, no use-case table), REQ-658 Use cases tab,
// REQ-660 no stages checklist, REQ-668 strategy PDF (saved to the out folder as strategy_<viewport>.pdf; page structure is read from it afterwards).
// Usage: [--session <run id>]. Screenshots shots/REQ-<n>_<viewport>.png. Reads only: the run Download builds the file in the browser, nothing is saved to the workspace.
import * as lib from './walklib.mjs';
import fs from 'node:fs';

const ADVANCED = ['Technique', 'Kind', 'Quality', 'Databricks AI instruction', 'MVP', 'Value'];
const fail = (f, cond, why) => { if (!cond) f.push(why); return !!cond; };
const visible = (page, name) => page.getByRole('combobox', { name, exact: true }).evaluateAll((els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0).length);
const tab = (page, re) => page.getByRole('navigation', { name: 'Results sections' }).getByRole('tab', { name: re });

// REQ-402 c116f1: Runs > Open lands on /monitor, so the 03 Review nav item is clicked to reach the Overview and Use cases tabs.
async function clickReviewNav(page) {
  if (/\/review\b/.test(page.url())) return;
  const nav = page.locator('header, nav').getByText(/^\s*(03\s*)?Review\s*$/).first();
  await nav.click({ timeout: 20000 });
  await page.waitForTimeout(2500);
}

async function openReview(page, a) {
  if (a.session) await page.goto(`${lib.APP}/#/review/${encodeURIComponent(a.session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  else {
    await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 3000);
    const rows = page.locator('[data-run-row]');
    await rows.first().waitFor({ timeout: 45000 }).catch(() => {});
    const n = await rows.count(); let opened = false;
    for (let i = 0; i < n && !opened; i++) {
      const txt = (await rows.nth(i).innerText()).toLowerCase();
      if (/running|queued|planned|deferred|failed/.test(txt)) continue;
      await page.getByRole('button', { name: 'Open', exact: true }).first().click();
      await page.waitForTimeout(4000);
      console.log('AFTER_OPEN', page.url().split('#')[1], JSON.stringify((await page.locator('body').innerText()).replace(/\s+/g,' ').slice(0, 300)));
      await clickReviewNav(page).catch((e) => console.log('NAV_FAIL', e.message.split('\n')[0]));
      if (await page.locator('[data-use-case-row]').first().waitFor({ timeout: 25000 }).then(() => true, () => false)) { opened = true; console.log('RUN_URL', page.url().split('#')[1]); break; }
      await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await rows.first().waitFor({ timeout: 45000 }).catch(() => {});
    }
    if (!opened) throw new Error(`no finished run on the Runs page opens a review (${n} rows)`);
  }
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
  await lib.settle(page, 2000);
}

async function row657(page) {
  const f = [];
  await tab(page, /^Overview\b/).click();
  await page.locator('[data-executive-summary]').waitFor({ timeout: 20000 }).catch(() => f.push('Overview has no executive summary'));
  await page.waitForTimeout(2000);
  const pos = await page.evaluate(() => {
    const y = (s) => { const e = document.querySelector(s); return e && e.offsetParent ? Math.round(e.getBoundingClientRect().top + scrollY) : null; };
    const main = document.querySelector('main') || document.body;
    const tables = [...main.querySelectorAll('table,[role=table],[role=grid]')].filter((e) => e.offsetParent).map((e) => (e.getAttribute('aria-label') || e.innerText.slice(0, 40)).replace(/\s+/g, ' '));
    const headings = [...main.querySelectorAll('h1,h2,h3')].filter((e) => e.offsetParent).map((e) => e.innerText.trim().replace(/\s+/g, ' ').slice(0, 50));
    return { summary: y('[data-executive-summary]'), stat: y('[data-stat]'), map: y('[data-value-map]'), rows: document.querySelectorAll('[data-use-case-row]').length, tables, headings, build: /suggested build order/i.test(document.body.innerText) };
  });
  console.log('OVERVIEW', JSON.stringify(pos));
  fail(f, pos.summary != null, 'executive summary not visible');
  fail(f, pos.summary != null && (pos.stat == null || pos.summary <= pos.stat), `executive summary (y ${pos.summary}) is below the figure tiles (y ${pos.stat})`);
  fail(f, pos.summary != null && (pos.map == null || pos.summary <= pos.map), `executive summary (y ${pos.summary}) is below the value map graph (y ${pos.map})`);
  fail(f, pos.map != null, 'no graph (value map) on Overview');
  fail(f, pos.rows === 0, `${pos.rows} use case rows on Overview`);
  fail(f, pos.tables.length === 0, `tables on Overview: ${pos.tables.join(' | ')}`);
  fail(f, !pos.build, 'Suggested build order still shows on Overview');
  return f;
}

async function row658(page) {
  const f = [];
  await tab(page, /^Use cases\b/).click().catch(() => {});
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 20000 });
  const top = (await page.locator('[data-use-case-row]').first().boundingBox()).y;
  fail(f, (await page.getByRole('radiogroup', { name: 'Sort' }).count()) === 0, 'a Sort radio group is still shown');
  const boxes = await page.evaluate((t) => [...document.querySelectorAll('[role="radio"], [data-sort-tile], [data-sort]')].filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= t).map((e) => e.textContent.trim().slice(0, 30)), top);
  fail(f, boxes.length === 0, `sort tiles above the rows: ${boxes.join(',')}`);
  const stats = await page.locator('[data-stat]').evaluateAll((els, t) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= t).length, top);
  fail(f, stats >= 1, 'no primary filter above the rows');
  for (const n of ADVANCED) fail(f, (await visible(page, n)) === 0, `${n} filter shows before Advanced is opened`);
  const adv = page.getByRole('button', { name: /^Advanced/ });
  fail(f, (await adv.count()) === 1, 'not exactly one Advanced button');
  if (await adv.count() === 1) { await adv.click(); for (const n of ADVANCED) fail(f, (await visible(page, n)) === 1, `${n} filter does not show once Advanced is open`); await adv.click(); }
  const heads = await page.locator('[data-sort-head]').count(); const marks = await page.locator('[data-sort-marker]:visible').count();
  fail(f, heads >= 1 && marks >= heads, `sortable heads ${heads}, visible sort markers ${marks}`);
  console.log('SORT', JSON.stringify({ heads, marks, stats }));
  return f;
}

async function row660(page) {
  const f = [];
  const stepper = page.locator('[data-run-stepper]');
  await tab(page, /^Use cases\b/).click().catch(() => {});
  fail(f, (await stepper.count()) === 0, 'stages checklist shows on Use cases');
  await tab(page, /^Overview\b/).click();
  await page.locator('[data-executive-summary]').waitFor({ timeout: 20000 }).catch(() => f.push('Overview did not open'));
  await page.waitForTimeout(1500);
  fail(f, (await stepper.count()) === 0, 'stages checklist shows on Overview');
  const t = await page.locator('body').innerText();
  fail(f, !(/Understand the business/i.test(t) && /Setup/.test(t)), 'Overview text lists the stage names (Setup, Understand the business)');
  return f;
}

async function row668(page, viewport, out) {
  const f = [];
  const btn = page.locator('[data-run-download] button[aria-haspopup="menu"]').first();
  if (!(await btn.count())) { f.push('no run Download menu on the Review page'); return f; }
  await btn.click();
  const dl = page.waitForEvent('download', { timeout: 240000 }).catch(() => null);
  await page.locator('[data-run-download-kind="pdf"]').first().click();
  const d = await dl;
  if (!d) { f.push('Strategy PDF click made no download in 240s'); return f; }
  const file = `${out}/strategy_${viewport}.pdf`;
  await d.saveAs(file);
  const size = fs.statSync(file).size;
  console.log('PDF', file, size, d.suggestedFilename());
  fail(f, size > 5000, `PDF is only ${size} bytes`);
  // counts the PDF pages are compared with, read from the run
  f.counts = await page.evaluate(() => ({ rows: document.querySelectorAll('[data-use-case-row]').length }));
  return f;
}

const a = lib.args();
const out = a.out || '.';
fs.mkdirSync(`${out}/shots`, { recursive: true });
const res = lib.results(out, { walk: 'c116v4', title: 'REQ-657 REQ-658 REQ-660 REQ-668 on a finished run' });
const browser = await lib.launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light', acceptDownloads: true });
  const row0 = { id: `served_${viewport}`, viewport, title: 'served assets' };
  try { await openReview(page, a); row0.served = await lib.servedAssets?.(page); } catch (e) { console.log('OPEN_FAIL', e.message.split('\n')[0]); row0.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
  const served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop())).catch(() => []);
  console.log('ASSETS', viewport, JSON.stringify(served));
  for (const [id, fn] of [['REQ-657', row657], ['REQ-658', row658], ['REQ-660', row660], ['REQ-668', (p) => row668(p, viewport, out)]]) {
    const row = { id: `${id}_${viewport}`, viewport, title: id, served };
    const m = lib.mark(log);
    try { const f = await fn(page); row.failures = [...f]; if (f.counts) row.counts = f.counts; }
    catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    row.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}`, fullPage: id === 'REQ-657' }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    Object.assign(row, lib.since(log, m));
    row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${row.id} failures=${row.failures.join(' | ')} console=${row.consoleErrors.length} page=${row.pageErrors.length} bad=${row.badResponses.join(',')}`);
    res.rows.push(row);
  }
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
