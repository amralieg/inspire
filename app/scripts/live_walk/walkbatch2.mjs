// Batch 2 walk (D-G37-2): one serverless live walk, one step per REQ. Each step drives the behaviour the ledger row asks for and returns its failures.
// Usage: node walkbatch2.mjs --out OUT --session <run id> --tables cat.sch.orders,cat.sch.customers [--col customer_id] [--mvp-url <MVP App url>] [--uc <use case title>] [--only REQ-376,...]
// A row is PASS only when its step has no failure and the page logged no console error, page error or 4xx/5xx, at 1440x900 and 1280x800. Writes OUT/results.json, OUT/batch2_result.tsv, OUT/shots/<REQ>.png.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { checks, checkSpec, applyExpected, SCREENS } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
import { spec as s481 } from './walk481.mjs';
import { spec as s482 } from './walk482.mjs';
import { spec as s529 } from './walk529.mjs';

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';

// Launch page with the fixture tables ticked in the tree, then Advanced Settings > Focus on part of your data > by hand (Data Management: Relationships, then Data filter).
async function openDataManagement(page, a) {
  const tables = String(a.tables || '').split(',').filter(Boolean);
  if (!tables.length) throw new Error('--tables required');
  const [cat, sch] = tables[0].split('.');
  await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await settle(page, 3000);
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator(`button[title="${cat}"]`).first().click({ timeout: 60000 });
  await page.locator(`button[title="${sch}"]`).first().click({ timeout: 60000 });
  for (const t of tables) await page.locator(`button[title="${t.split('.')[2]}"]`).first().click({ timeout: 60000 });
  await settle(page, 2000);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
  await page.getByRole('button', { name: /Focus on part of your data/ }).click();
  await page.getByRole('radio', { name: /Set filters by hand/ }).click();
  await page.locator('[data-relationships]').waitFor({ timeout: 30000 });
}
const source = (page, n) => page.locator('[data-list="source"]').getByRole('button', { name: n, exact: true });
const target = (page, n) => page.locator('[data-list="target"]').getByRole('button', { name: n, exact: true });
const tableName = (a, i) => String(a.tables).split(',')[i].split('.')[2];

// The generated MVP App: the Open App link of the Build page (REQ-067 walk), or --mvp-url.
async function openMvp(page, a) {
  if (a['mvp-url']) { await page.goto(a['mvp-url'], { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 4000); return; }
  if (!a['uc-id']) throw new Error('--mvp-url or --uc-id required for the generated App rows');
  await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await settle(page, 4000);
  const href = await page.locator('a:has-text("Open App")').first().getAttribute('href', { timeout: 30000 });
  await page.goto(href, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await settle(page, 5000);
}
// Visit the generated App's pages until one holds the selector; returns the page hash or ''.
async function findPageWith(page, selector) {
  if (await page.locator(selector).count()) return page.url();
  const hrefs = await page.locator('a[href^="#/"]').evaluateAll((es) => [...new Set(es.map((e) => e.getAttribute('href')))]);
  for (const h of hrefs.slice(0, 12)) {
    await page.evaluate((x) => { window.location.hash = x; }, h);
    await page.waitForTimeout(2500);
    if (await page.locator(selector).count()) return page.url();
  }
  return '';
}
async function reviewList(page, a) {
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
  const all = page.getByText(/^Show all \d+/).first(); if (await all.isVisible().catch(() => false)) await all.click();
}

const STEPS = {
  'REQ-361': async (page, a, c) => { // Data Management: two sections, Relationships first, Data filter second
    await openDataManagement(page, a);
    await c.visible(page.getByText(/Data Management/i), 'no section or step named Data Management');
    const order = await page.evaluate(() => { const r = document.querySelector('[data-relationships]'); const f = document.querySelector('[data-section="data-filter"]'); return r && f ? (r.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING ? 'relationships-then-filter' : 'filter-then-relationships') : `missing relationships=${!!r} filter=${!!f}`; });
    c.ok(order === 'relationships-then-filter', `section order: ${order}`);
    c.note(order);
  },
  'REQ-366': async (page, a, c) => { // Start: each run shows its saved profile and a Download profile action that saves the file
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 4000);
    const rows = page.locator('[data-run]:not([data-run="demo"])');
    const n = await rows.count();
    c.ok(n > 0, 'Start lists no run, nothing proven');
    let proven = 0;
    for (let i = 0; i < Math.min(n, 15) && !proven; i++) {
      const row = rows.nth(i);
      await row.getByRole('button', { name: /^More for / }).click().catch(() => {});
      const item = page.getByRole('menuitem', { name: 'Download profile' });
      if (!(await item.count())) continue;
      if (await item.first().isDisabled().catch(() => true)) { await page.keyboard.press('Escape'); continue; }
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }).catch(() => null), item.first().click()]);
      c.ok(dl && /^inspire_profile_.+\.json$/.test(dl.suggestedFilename()), `Download profile saved ${dl ? dl.suggestedFilename() : 'no file'}`);
      if (dl) { proven++; c.note(`downloaded ${dl.suggestedFilename()}`); }
    }
    c.ok(proven > 0, `no run on Start has a saved profile with an enabled Download profile (${n} runs), nothing proven`);
  },
  'REQ-376': async (page, a, c) => { // many links, one click each, no Add link / Done
    await openDataManagement(page, a);
    const col = a.col || 'customer_id';
    await source(page, tableName(a, 0)).click();
    await target(page, tableName(a, 1)).click();
    await page.getByRole('button', { name: 'Link', exact: true }).click();
    const d = page.locator('[data-link-dialog]');
    await d.getByRole('list', { name: `Columns of ${tableName(a, 0)}` }).waitFor({ timeout: 20000 });
    c.ok((await d.getByRole('button', { name: 'Done', exact: true }).count()) === 0, 'a Done step exists');
    c.ok((await d.getByRole('button', { name: 'Add link', exact: true }).count()) === 0, 'an Add link step exists');
    await d.getByRole('list', { name: `Columns of ${tableName(a, 0)}` }).getByRole('button', { name: col, exact: true }).click();
    await d.getByRole('list', { name: `Columns of ${tableName(a, 1)}` }).getByRole('button', { name: col, exact: true }).click();
    await d.getByRole('button', { name: 'Link', exact: true }).click();
    c.ok((await page.locator('[data-relationship]').count()) === 1, 'the first pair is not shown at once');
    c.ok((await source(page, tableName(a, 0)).getAttribute('aria-pressed')) === 'true', 'the Source pick reset after one link');
    c.note('one click on Link added the pair; Source pick kept');
  },
  'REQ-378': async (page, a, c) => { // a column search shows no connection error when Databricks answers
    await openDataManagement(page, a);
    await page.getByRole('searchbox', { name: 'Search column names' }).fill(String(a.col || 'customer').slice(0, 8));
    await page.waitForTimeout(8000);
    const text = await page.locator('[data-section="data-filter"]').innerText();
    c.ok(!/lost its connection/i.test(text), 'the search shows "lost its connection to Databricks"');
    const hits = await page.locator('[data-column-hit]').count();
    c.ok(hits > 0, 'the search returned no column hit, nothing proven');
    c.note(`${hits} column hits, no connection error`);
  },
  'REQ-382': async (page, a, c) => { // Source / Link / Target side by side, no clipping, no sideways scroll
    await openDataManagement(page, a);
    const g = await page.evaluate(() => {
      const sec = document.querySelector('[data-relationships]'); const s = sec.querySelector('[data-list="source"]'); const t = sec.querySelector('[data-list="target"]');
      const B = (e) => e.getBoundingClientRect(); const sb = B(s); const tb = B(t); const cb = B(sec);
      return { side: sb.right <= tb.left + 1 && Math.abs(sb.top - tb.top) < 40, inside: sb.left >= cb.left - 1 && tb.right <= cb.right + 1, vw: document.documentElement.clientWidth, scrollX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, secX: sec.scrollWidth > sec.clientWidth + 1 };
    });
    c.ok(g.side, 'Source and Target lists are not side by side');
    c.ok(g.inside, 'a list is clipped outside the section');
    c.ok(!g.scrollX && !g.secX, 'sideways scroll on the page or the section');
    c.note(JSON.stringify(g));
  },
  'REQ-383': async (page, a, c) => { // Data filter is only a column-name search
    await openDataManagement(page, a);
    const sec = page.locator('[data-section="data-filter"]');
    c.ok((await sec.locator('button[title]').count()) === 0, 'a tree or picker button is in the Data filter section');
    const before = await sec.innerText();
    c.ok(!/Pick tables, schemas or catalogs|table picker|read whole/i.test(before), 'picker text is in the section');
    await page.getByRole('searchbox', { name: 'Search column names' }).fill(a.col || 'customer_id');
    await page.locator('[data-column-hit]').first().waitFor({ timeout: 30000 }).catch(() => {});
    const hits = await sec.locator('[data-column-hit]').count();
    c.ok(hits > 0, 'the search listed no column, nothing proven');
    c.ok((await sec.locator('button[title]').count()) === 0, 'the search added a tree or picker');
    c.note(`${hits} column hits, no tree`);
  },
  'REQ-399': async (page, a, c) => { // Explain fills Why it is flagged in place; the Genie panel does not open
    await openMvp(page, a);
    const where = await findPageWith(page, '.cell-t');
    c.ok(where, 'no page of the generated App lists records, nothing proven');
    if (!where) return;
    await page.locator('.cell-t').first().click();
    await page.locator('dialog.drawer[open]').waitFor({ timeout: 20000 });
    c.ok((await page.locator('aside[aria-label="Ask Genie"]').count()) === 0, 'the Genie panel is open before Explain');
    const btn = page.getByRole('region', { name: 'Why it is flagged' }).getByRole('button', { name: 'Explain' });
    c.ok((await btn.count()) > 0, 'the drawer has no Explain button, nothing proven');
    if (!(await btn.count())) return;
    await btn.click();
    await page.locator('dialog.drawer[open] [data-explained]').waitFor({ timeout: 60000 }).catch(() => {});
    c.ok((await page.locator('dialog.drawer[open] [data-explained]').count()) > 0, 'Explain did not fill the Why block');
    c.ok((await page.locator('aside[aria-label="Ask Genie"]').count()) === 0, 'Explain opened the Genie panel');
    c.note('Explain answered in the drawer, no Genie panel');
  },
  'REQ-481': (page, a, c) => spec(page, s481, a, c),
  'REQ-482': (page, a, c) => spec(page, s482, a, c),
  'REQ-483': async (page, a, c) => { // Build is never blocked by app read access (dialog opened, never submitted)
    await reviewList(page, a);
    const title = a.uc;
    const cb = title ? page.getByRole('checkbox', { name: `Select ${title}`, exact: true }) : page.getByRole('checkbox', { name: UC_SELECT }).first();
    await cb.check().catch(async () => { await cb.evaluate((e) => e.click()); });
    await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
    const d = page.locator('[role=dialog]').first();
    await d.waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const build = d.getByRole('button', { name: /^(Re)?build( MVP)?$|^Start build$/i });
      if (await build.count()) break;
      const next = d.getByRole('button', { name: /^Next/ }).first();
      if (!(await next.count())) break;
      await page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next/.test(x.textContent || '')); return !b || !b.disabled; }, null, { timeout: 120000 }).catch(() => {});
      await next.click().catch(() => {}); await page.waitForTimeout(3000);
    }
    const text = await d.innerText();
    const build = d.getByRole('button', { name: /^(Re)?build( MVP)?$|^Start build$/i });
    c.ok((await build.count()) > 0, 'the summary step with a Build button was not reached, nothing proven');
    if (await build.count()) c.ok(await build.first().isEnabled(), 'the Build button is disabled');
    c.ok(!/Build waits until the App can read/i.test(text), 'the dialog says Build waits until the App can read this data');
    c.note('Build enabled on the summary step, no waiting box');
  },
  'REQ-508': async (page, a, c) => { // one design system everywhere: tokens defined and the same primary and font on every page
    const seen = {};
    for (const [k, h] of [['home', '#/home'], ['start', '#/start'], ['launch', '#/launch'], ['review', `#/review/${a.session}`]]) {
      await page.goto(`${APP}/${h}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await settle(page, 3000);
      seen[k] = await page.evaluate(() => {
        const root = getComputedStyle(document.documentElement);
        const tokens = ['--color-primary', '--color-primary-hover', '--radius-md', '--shadow-e1', '--dur-base', '--ease-out', '--z-index-dialog'].map((t) => [t, root.getPropertyValue(t).trim()]);
        const btn = document.querySelector('button[data-variant="primary"], main button:not([data-variant])');
        return { tokens, font: getComputedStyle(document.body).fontFamily, btn: btn ? getComputedStyle(btn).backgroundColor : '' };
      });
    }
    for (const [k, v] of Object.entries(seen)) for (const [t, val] of v.tokens) c.ok(val, `${k}: design token ${t} is not defined`);
    const fonts = new Set(Object.values(seen).map((v) => v.font)); c.ok(fonts.size === 1, `body font differs between pages: ${[...fonts].join(' | ')}`);
    const prim = new Set(Object.values(seen).map((v) => v.tokens[0][1])); c.ok(prim.size === 1, `primary token differs between pages: ${[...prim].join(' | ')}`);
    c.note(`tokens + font identical on ${Object.keys(seen).join(', ')}`);
  },
  'REQ-529': (page, a, c) => spec(page, s529, a, c),
  'REQ-537': async (page, a, c) => { // One by one wizard with a switch to All records, in the generated App
    await openMvp(page, a);
    const where = await findPageWith(page, '[data-focus-mode]');
    c.ok(where, 'no page of the generated App has the One by one / All records switch, nothing proven');
    if (!where) return;
    const one = page.getByRole('button', { name: 'One by one' }); const all = page.getByRole('button', { name: 'All records' });
    c.ok((await one.count()) > 0 && (await all.count()) > 0, 'One by one or All records toggle missing');
    c.ok((await page.locator('[data-wiz-step], [data-focus-step], .focus').count()) > 0 || (await one.getAttribute('aria-pressed')) === 'true', 'the One by one wizard is not shown');
    await all.click(); await page.waitForTimeout(2500);
    c.ok((await all.getAttribute('aria-pressed')) === 'true', 'All records did not become the active mode');
    await one.click(); await page.waitForTimeout(2000);
    c.ok((await one.getAttribute('aria-pressed')) === 'true', 'switching back to One by one failed');
    c.note('toggled One by one <-> All records');
  },
  'REQ-552': async (page, a, c) => { // Settings: "Tune values from the data" ticked by default, an untick persists, cards show no ROI box
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await settle(page, 3000);
    const LABEL = 'Tune values from the data go/inspire processed';
    await page.getByRole('button', { name: /Settings/ }).first().click({ timeout: 20000 });
    const box = page.getByRole('checkbox', { name: LABEL });
    await box.waitFor({ timeout: 30000 });
    const start = await box.isChecked();
    try {
      await box.setChecked(!start); await settle(page, 1500);
      await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 3000);
      await page.getByRole('button', { name: /Settings/ }).first().click({ timeout: 20000 });
      const again = page.getByRole('checkbox', { name: LABEL }); await again.waitFor({ timeout: 30000 });
      c.ok((await again.isChecked()) === !start, 'the changed setting did not survive a reload');
    } finally { // D-33: put the setting back
      const b = page.getByRole('checkbox', { name: LABEL });
      if (await b.count()) await b.setChecked(start).catch(() => {});
      await page.waitForTimeout(1500);
    }
    await reviewList(page, a);
    c.ok((await page.locator('[data-roi-box], [data-roi-empty]').count()) === 0, 'a use case card shows an ROI box');
    c.ok(!/\bROI\b/.test(await page.locator('body').innerText()), 'the word ROI is shown on Review');
    c.note(`setting default ${start ? 'ticked' : 'unticked'}, toggled, persisted, restored; no ROI box`);
  },
};

async function spec(page, sp, a, c) { // reuse an existing one-row spec: its steps then its expectations
  await page.goto(APP + sp.route(a), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await settle(page, 3000);
  const r = await checkSpec(page, sp, a);
  for (const f of r.failures) c.ok(false, f);
  c.note(`${sp.id} spec passed`);
}

const a = args();
const out = a.out || '.';
const only = a.only ? String(a.only).split(',') : Object.keys(STEPS);
const res = results(out, { walk: 'batch2', title: 'Batch 2 rows' });
const browser = await launch();
if (!a.uc) { // first use case of the session, so the Review rows have a stable pick
  const { context, page } = await openContext(browser, { viewport: 'desktop' });
  try { await reviewList(page, a); a.uc = ((await page.getByRole('checkbox', { name: UC_SELECT }).first().getAttribute('aria-label')) || '').replace(/^Select /, ''); } catch (e) { console.log('no auto uc', String(e.message).slice(0, 120)); }
  await context.close();
}
const rows = {};
for (const id of only) {
  rows[id] = { pass: true, evidence: [] };
  for (const viewport of SCREENS) {
    const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
    const c = checks(); const notes = []; c.note = (n) => notes.push(n);
    const m = mark(log); const row = { id: `${id}_${viewport}`, viewport, title: id };
    try { await STEPS[id](page, a, c); } catch (e) { c.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 220)}`); }
    const seen = applyExpected(since(log, m), []);
    Object.assign(row, seen, { failures: c.failures, notes });
    row.pageUrl = page.url();
    const clean = !c.failures.length && !seen.consoleErrors.length && !seen.pageErrors.length && !seen.badResponses.length;
    row.rag = clean ? 'PASS' : 'FAIL';
    row.shot = `shots/${id}${viewport === 'desktop' ? '' : '_1280'}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    console.log(`${row.rag} ${row.id} ${[...c.failures, ...seen.consoleErrors.map((x) => 'console: ' + x), ...seen.pageErrors, ...seen.badResponses.map((x) => 'http: ' + x)].join(' | ').slice(0, 400)} ${notes.join('; ')}`);
    if (!clean) rows[id].pass = false;
    rows[id].evidence.push(`${viewport}: ${clean ? notes.join('; ') || 'ok' : [...c.failures, ...seen.consoleErrors, ...seen.pageErrors, ...seen.badResponses].join(' | ').slice(0, 300)}`);
    res.rows.push(row);
    res.save();
    await context.close();
  }
}
await browser.close();
const clean = (s) => String(s).replace(/[\t\r\n]+/g, ' ');
writeFileSync(`${out}/batch2_result.tsv`, Object.entries(rows).map(([id, r]) => `${id}\t${r.pass ? 'PASS' : 'FAIL'}\t${clean(r.evidence.join(' || '))}`).join('\n') + '\n');
res.save();
console.log('BATCH2 ' + Object.entries(rows).map(([id, r]) => `${id}=${r.pass ? 'PASS' : 'FAIL'}`).join(' '));
process.exit(Object.values(rows).every((r) => r.pass) ? 0 : 1);
