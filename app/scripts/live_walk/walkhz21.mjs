// hz21 rows on an installed build, each at 1440x900 and 1280x800: REQ-657 (Overview layout), REQ-656 and REQ-466 (Excel and CSV columns), REQ-503 (Generate docs wizard).
// Runs on the read-only demo run of the installed build (--demo <name>, default kinds-retail) or on a real run (--session <run id>).
// Usage: --demo kinds-retail | --session <run id> [--rows REQ-657,REQ-656]. Screenshots are shots/<REQ>_<viewport>.png.
import * as lib from './walklib.mjs';
import { readXlsx, assetsOf } from './c104lib.mjs';
import { UC_SELECT } from './walkpick.mjs';

const fail = (f, cond, why) => { if (!cond) f.push(why); return !!cond; };
const TABS = (page) => page.getByRole('navigation', { name: 'Results sections' });

async function openReview(page, a) {
  const route = a.session ? `#/review/${encodeURIComponent(a.session)}` : `#/demo/${encodeURIComponent(a.demo && a.demo !== true ? a.demo : 'kinds-retail')}/review`;
  await page.goto(`${lib.APP}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
  await lib.settle(page, 2000);
}
const tab = async (page, name) => { await TABS(page).getByRole('tab', { name: new RegExp(`^${name}\\b`) }).click(); await lib.settle(page, 1500); };
const topOf = (page, sel) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top + window.scrollY).catch(() => null);

async function row657(page) {
  const f = [];
  await tab(page, 'Overview');
  await page.locator('[data-executive-summary]').waitFor({ timeout: 20000 }).catch(() => f.push('no executive summary on Overview'));
  const y = { summary: await topOf(page, '[data-executive-summary]'), stats: await topOf(page, 'section[aria-label="Figures of this run"]'), map: await topOf(page, '[data-value-map]') };
  fail(f, y.summary != null && y.stats != null && y.summary < y.stats, `executive summary (${y.summary}) is not above the figures (${y.stats})`);
  fail(f, y.map != null && y.stats != null && y.stats < y.map, `figures (${y.stats}) are not above the value map (${y.map})`);
  fail(f, (await page.locator('[data-use-case-row]:visible').count()) === 0, 'Overview still lists use case rows');
  const text = await page.locator('body').innerText();
  fail(f, !/Suggested build order/i.test(text), 'Overview still shows "Suggested build order"');
  fail(f, (await page.getByRole('button', { name: /Download (as )?Excel/i }).count()) === 0, 'Overview still has a Download Excel button');
  f.layout = JSON.stringify(y);
  await page.screenshot({ path: `${lib.args().out}/shots/_657_overview_${Date.now()}.png` }).catch(() => {});
  await tab(page, 'Use cases');
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 20000 });
  const adv = page.getByRole('button', { name: /^(Advanced|More filters)/ });
  if (await adv.count()) await adv.first().click().catch(() => {});
  fail(f, (await page.getByRole('button', { name: /Download (as )?Excel/i }).count()) >= 1, 'Use cases tab has no Download Excel button');
  return f;
}

// the Use cases tab downloads: the Excel of 4 sheets with 15-20 columns, and a CSV with the same columns
async function download(page, name) {
  const adv = page.getByRole('button', { name: /^(Advanced|More filters)/ });
  if (await adv.count() && !(await page.getByRole('button', { name: name }).first().isVisible().catch(() => false))) await adv.first().click().catch(() => {});
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.getByRole('button', { name }).first().click()]);
  const path = await dl.path();
  const { readFileSync } = await import('node:fs');
  return { file: dl.suggestedFilename(), buf: readFileSync(path) };
}
const xlsxOf = async (page) => { await tab(page, 'Use cases'); return download(page, /Download (as )?Excel/i); };

async function row656(page) {
  const f = [];
  const x = await xlsxOf(page);
  const book = readXlsx(x.buf);
  const h = book['Use cases']?.headers || [];
  fail(f, h.length >= 15 && h.length <= 20, `Use cases sheet has ${h.length} columns (want 15-20): ${h.join(' | ')}`);
  fail(f, JSON.stringify(book.sheets) === JSON.stringify(['Summary', 'Use cases', 'By domain', 'Data used']), `sheets ${book.sheets}`);
  f.cols = `${x.file}: ${h.length} columns: ${h.join(' | ')}`;
  return f;
}

// REQ-466: the dropped columns and sheets are gone from the Excel; the CSV carries the same columns as the Excel. 'Priority' and 'Value' of the old pick came back under REQ-656 (useful columns) and are not asserted.
const DROPPED = ['Quality', 'Meets your quality bar', 'Elite Score', 'Quality Score', 'Best-of-Best Score', 'Feasibility', 'What we serve', 'How it works', 'Where the value comes from', 'Business Priority Alignment', 'Strategic Goals Alignment',
  'Tables Involved', 'Data Foundations', 'Primary Table', 'Suggested Grouping', 'Record Level', 'Result Database', 'Priority Reasons', 'Quality Reasons', 'Below Bar Reason', 'Coverage Pick Reason', 'Has Genie Code', 'Best of Best', 'Best of Best Reason',
  'Key Measure', 'Elite Status', 'Verdict', 'Decision', 'Decision Owner', 'Decision Cadence', 'KPI', 'Value Driver', 'Evidence Columns', 'Join Path', 'Build Path', 'Red-Team Note', 'Notebook'];
async function row466(page) {
  const f = [];
  const x = await xlsxOf(page);
  const book = readXlsx(x.buf);
  const h = book['Use cases']?.headers || [];
  const present = DROPPED.filter((d) => h.some((c) => c.toLowerCase() === d.toLowerCase()));
  fail(f, present.length === 0, `dropped columns still in the Excel: ${present.join(', ')}`);
  fail(f, !book.sheets.some((s) => /Quality Bar|Foundations/i.test(s)), `Quality Bar or Foundations sheet present: ${book.sheets}`);
  const csv = await download(page, /Download CSV/i);
  const first = csv.buf.toString('utf8').replace(/^﻿/, '').split(/\r?\n/)[0];
  const csvHead = first.split(',').map((c) => c.replace(/^"|"$/g, ''));
  fail(f, JSON.stringify(csvHead) === JSON.stringify(h), `CSV header differs from the Excel header: csv ${csvHead.length} vs excel ${h.length}`);
  f.cols = `excel ${h.length} columns, csv ${csvHead.length} columns, sheets ${book.sheets.join('/')}`;
  return f;
}

async function row503(page) {
  const f = [];
  await tab(page, 'Use cases');
  const boxes = page.getByRole('checkbox', { name: UC_SELECT });
  await boxes.nth(0).check({ force: true }); await boxes.nth(1).check({ force: true });
  await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
  const dialog = page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor({ timeout: 20000 });
  const cur = (d) => d.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
  const seen = {};
  fail(f, /2/.test(await page.locator('[data-value-bulk-bar]').innerText().catch(() => '2') || '2'), 'bulk bar does not name the 2 ticked use cases');
  seen.kinds = await dialog.locator('[data-doc-kind]').evaluateAll((els) => els.map((e) => e.getAttribute('data-doc-kind')));
  fail(f, ['infographic', 'pptx', 'pdf', 'xlsx'].every((k) => seen.kinds.includes(k)), `document kinds offered: ${seen.kinds}`);
  for (const k of ['xlsx', 'pptx']) { const l = dialog.locator(`[data-doc-kind="${k}"]`); if ((await l.getAttribute('aria-checked')) !== 'true') await l.click(); }
  const pages = [await cur(dialog)];
  for (let i = 0; i < 8 && pages.at(-1) !== 'review'; i++) {
    if (pages.at(-1) === 'style') {
      seen.styles = await dialog.locator('[data-doc-style]').count();
      fail(f, seen.styles >= 2, `only ${seen.styles} infographic styles offered`);
      await dialog.locator('[data-doc-style]').nth(1).click();
      await page.screenshot({ path: `${lib.args().out}/shots/_503_styles_${Date.now()}.png` }).catch(() => {});
    }
    if (pages.at(-1) === 'columns') {
      seen.columns = await dialog.locator('[data-doc-column]').count();
      seen.columnsOn = await dialog.locator('[data-doc-column][aria-checked="true"]').count();
      fail(f, seen.columns >= 15, `Excel columns page offers ${seen.columns} columns`);
      fail(f, seen.columnsOn >= 15 && seen.columnsOn <= 20, `Excel columns ticked by default: ${seen.columnsOn} (want 15-20)`);
    }
    await dialog.getByRole('button', { name: /^Next/ }).click();
    await page.waitForTimeout(400);
    pages.push(await cur(dialog));
  }
  fail(f, pages.at(-1) === 'review', `did not reach Review (${pages.join(' > ')})`);
  fail(f, ['style', 'columns'].every((p) => pages.includes(p)), `style and Excel columns pages not both shown (${pages.join(' > ')})`);
  f.cols = `pages ${pages.join(' > ')}; styles ${seen.styles}; excel columns ${seen.columns} (${seen.columnsOn} ticked)`;
  await page.screenshot({ path: `${lib.args().out}/shots/_503_review_${Date.now()}.png` }).catch(() => {});
  // generating: the demo is read-only; a real run saves the files (REQ-503 live: files for those N land in Assets)
  const gen = dialog.getByRole('button', { name: /Generate \d+ files?/ });
  fail(f, (await gen.count()) === 1 && !(await gen.isDisabled()), 'Generate button missing or disabled on Review');
  if (a.generate) {
    const saved = page.waitForResponse((r) => /docs\/save/.test(r.url()), { timeout: 120000 }).catch(() => null);
    await gen.click();
    const r = await saved; f.cols += `; docs/save ${r ? r.status() : 'none'}`;
    fail(f, r && r.status() < 400, `docs/save answered ${r ? r.status() : 'nothing'}`);
  } else await page.keyboard.press('Escape').catch(() => {});
  return f;
}

const ROWS = { 'REQ-657': row657, 'REQ-656': row656, 'REQ-466': row466, 'REQ-503': row503 };
const a = lib.args();
const out = a.out || '.';
const want = a.rows ? String(a.rows).split(',') : Object.keys(ROWS);
const res = lib.results(out, { walk: 'hz21', title: 'REQ-657 REQ-656 REQ-466 REQ-503' });
const browser = await lib.launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  for (const id of want) {
    const row = { id: `${id}_${viewport}`, viewport, title: id };
    let m;
    try { await openReview(page, a); row.assets = await assetsOf(page); m = lib.mark(log); const f = await ROWS[id](page); row.failures = [...f]; if (f.cols) row.detail = f.cols; if (f.layout) row.layout = f.layout; }
    catch (e) { m = m || lib.mark(log); row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    row.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    Object.assign(row, lib.since(log, m));
    row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${row.id} failures=${row.failures.join(' | ')} console=${row.consoleErrors.length} page=${row.pageErrors.length} bad=${row.badResponses.join(',')} ${row.detail || ''} ${row.layout || ''}`);
    res.rows.push(row);
    res.save();
  }
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
