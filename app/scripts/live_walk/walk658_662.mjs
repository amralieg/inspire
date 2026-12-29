// REQ-658..662 live walk on an installed build: one run is opened from the Runs page (or --session <id>), each row is checked at 1440x900 and 1280x800.
// 658 Use cases: no sort tiles, primary filters inline, the other six under Advanced. 659 Runs: the discovery cost figure is a button that opens the hours.
// 660 Review: no stages checklist on Use cases or Overview. 661 Strategy Docs is a bordered button as tall as Build MVP.
// 662 Strategy Docs with only Infographic: every Next click moves to a new page (at most 5 clicks to Review).
// Usage: --session <run id> (optional). Screenshots are shots/REQ-<n>_<viewport>.png; one row per REQ and viewport in results.json.
import * as lib from './walklib.mjs';

const ADVANCED = ['Technique', 'Kind', 'Quality', 'Databricks AI instruction', 'MVP', 'Value'];
const fail = (f, cond, why) => { if (!cond) f.push(why); return !!cond; };
const visible = (page, name) => page.getByRole('combobox', { name, exact: true }).evaluateAll((els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0).length);

async function openReview(page, a) {
  if (a.session) { await page.goto(`${lib.APP}/#/review/${encodeURIComponent(a.session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); }
  else {
    await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 3000);
    const rows = page.locator('[data-run-row]');
    await rows.first().waitFor({ timeout: 45000 }).catch(() => {});
    const n = await rows.count();
    let opened = false;
    for (let i = 0; i < n && !opened; i++) {
      // a Runs row can re-render while it is read (innerText timeout): that row is skipped, the next finished run is tried
      const ok = await (async () => {
        const txt = (await rows.nth(i).innerText()).toLowerCase();
        if (/running|queued|planned|deferred|failed/.test(txt)) return false;
        await rows.nth(i).click();
        // a Runs row opens a side drawer; its footer Open button (last Open on the page) goes to the review
        await page.getByRole('button', { name: 'Open', exact: true }).last().click();
        // a run the launch ledger cannot place is refused by design (SEC-02, 403 on /api/run/<id>): try the next finished run
        return page.locator('[data-use-case-row]').first().waitFor({ timeout: 25000 }).then(() => true, () => false);
      })().catch(() => false);
      if (ok) { opened = true; break; }
      await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await rows.first().waitFor({ timeout: 45000 }).catch(() => {});
    }
    if (!opened) throw new Error(`no finished run on the Runs page opens a review (${n} rows)`);
  }
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
  await lib.settle(page, 2000);
}

async function row658(page) {
  const f = [];
  const top = (await page.locator('[data-use-case-row]').first().boundingBox()).y;
  fail(f, (await page.getByRole('radiogroup', { name: 'Sort' }).count()) === 0, 'a Sort radio group is still shown');
  const boxes = await page.evaluate((t) => [...document.querySelectorAll('[role="radio"], [data-sort-tile], [data-sort]')].filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= t).map((e) => e.textContent.trim().slice(0, 30)), top);
  fail(f, boxes.length === 0, `sort tiles above the use cases: ${boxes.join(',')}`);
  const stats = await page.locator('[data-stat]').evaluateAll((els, t) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= t).length, top);
  fail(f, stats >= 1, 'no primary filter shows above the rows');
  for (const n of ADVANCED) fail(f, (await visible(page, n)) === 0, `${n} filter is shown before Advanced is opened`);
  const adv = page.getByRole('button', { name: /^Advanced/ });
  fail(f, (await adv.count()) === 1, 'there is not exactly one Advanced button');
  if (await adv.count() === 1) {
    await adv.click();
    for (const n of ADVANCED) fail(f, (await visible(page, n)) === 1, `${n} filter does not show once Advanced is open`);
    await adv.click();
  }
  const heads = await page.locator('[aria-sort], [data-sort-header], [data-sort-marker]').count();
  fail(f, heads > 0, 'no sortable column header carries a sort marker (aria-sort / data-sort-header)');
  return f;
}

async function row660(page) {
  const f = [];
  const stepper = page.locator('[data-run-stepper]');
  fail(f, (await stepper.count()) === 0, 'stages checklist shows on Use cases');
  await page.getByRole('navigation', { name: 'Results sections' }).getByRole('tab', { name: /^Overview\b/ }).click();
  await page.locator('[data-executive-summary]').waitFor({ timeout: 20000 }).catch(() => f.push('Overview did not open'));
  await page.waitForTimeout(1500);
  fail(f, (await stepper.count()) === 0, 'stages checklist shows on Overview');
  const t = await page.locator('body').innerText();
  fail(f, !/Understand the business/i.test(t) || !/Setup/.test(t), 'Overview text still lists the stage names (Setup, Understand the business)');
  await page.getByRole('navigation', { name: 'Results sections' }).getByRole('tab', { name: /^Use cases\b/ }).click().catch(() => {});
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 20000 });
  return f;
}

async function row661(page) {
  const f = [];
  const rows = page.locator('[data-use-case-row]');
  const n = Math.min(await rows.count(), 5);
  let seen = 0;
  for (let i = 0; i < n; i++) {
    const p = await rows.nth(i).evaluate((e) => {
      const b = [...e.querySelectorAll('button')]; const build = b.find((x) => /Build MVP/.test(x.textContent)); const docs = b.find((x) => /Strategy Docs/.test(x.textContent));
      return docs ? { border: getComputedStyle(docs).borderTopWidth, dh: docs.getBoundingClientRect().height, bh: build ? build.getBoundingClientRect().height : null, deco: getComputedStyle(docs).textDecorationLine } : null;
    });
    if (!p) continue; seen++;
    fail(f, p.border !== '0px', `row ${i}: Strategy Docs has no border (a text link)`);
    fail(f, p.bh != null && Math.abs(p.dh - p.bh) <= 1, `row ${i}: Strategy Docs height ${p.dh} vs Build MVP ${p.bh}`);
    fail(f, p.deco !== 'underline', `row ${i}: Strategy Docs is underlined`);
  }
  fail(f, seen > 0, 'no row offers a Strategy Docs button');
  return f;
}

async function row662(page) {
  const f = [];
  const boxes = page.locator('[data-use-case-row] input[type=checkbox], [data-use-case-row] [role=checkbox]');
  if (!(await boxes.count())) { f.push('no use case checkbox to select'); return f; }
  await boxes.first().check({ force: true }).catch(async () => { await boxes.first().click({ force: true }); });
  await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Strategy Docs/ }).click();
  const dialog = page.getByRole('dialog', { name: /Strategy Docs/ });
  await dialog.waitFor({ timeout: 20000 });
  const cur = (d) => d.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
  const scope = dialog.locator('[data-doc-scope="each"]'); // hidden when a single use case is selected (one document per use case already)
  if (await scope.count()) await scope.click();
  for (const k of ['pptx', 'pdf', 'xlsx', 'docx']) { const l = dialog.locator(`[data-doc-kind="${k}"]`); if (await l.count() && (await l.getAttribute('aria-checked')) === 'true') await l.click(); }
  { const inf = dialog.locator('[data-doc-kind="infographic"]'); if (await inf.count() && (await inf.getAttribute('aria-checked')) !== 'true') await inf.click(); }
  fail(f, (await dialog.locator('[data-doc-kind="infographic"]').getAttribute('aria-checked')) === 'true', 'Infographic is not the ticked kind');
  const pages = [await cur(dialog)]; const texts = [await dialog.locator('[data-docs-page]:visible').first().innerText()];
  let clicks = 0;
  while (pages.at(-1) !== 'review' && clicks < 12) {
    await dialog.getByRole('button', { name: /^Next/ }).click(); clicks++;
    await page.waitForTimeout(400);
    pages.push(await cur(dialog)); texts.push(await dialog.locator('[data-docs-page]:visible').first().innerText());
    fail(f, pages.at(-1) !== pages.at(-2), `Next click ${clicks} stayed on ${pages.at(-1)}`);
    fail(f, texts.at(-1) !== texts.at(-2), `Next click ${clicks} showed the same content`);
  }
  fail(f, pages.at(-1) === 'review', `did not reach Review (${pages.join(' > ')})`);
  fail(f, !pages.includes('include') && !pages.includes('columns'), `content-blocks or Excel-columns page shown (${pages.join(' > ')})`);
  fail(f, clicks <= 5, `${clicks} Next clicks to reach Review (${pages.join(' > ')})`);
  f.pages = pages.join(' > ');
  await page.keyboard.press('Escape').catch(() => {});
  return f;
}

async function row659(page) {
  const f = [];
  await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await lib.settle(page, 3000);
  const box = page.locator('[data-run-row] [data-consultant-saved]').first();
  if (!(await box.count())) { f.push('no run row shows a discovery cost figure ([data-consultant-saved])'); return f; }
  const open = box.locator('button[data-consultant-open]');
  fail(f, (await open.count()) === 1, 'the discovery cost figure is not a button');
  if (await open.count() === 1) {
    await open.click();
    fail(f, (await open.getAttribute('aria-expanded')) === 'true', 'the figure does not expand on click');
    fail(f, (await box.locator('input').count()) > 0, 'no hours shown under the figure');
  }
  return f;
}

const ALL_ROWS = [['REQ-659', row659, false], ['REQ-658', row658, true], ['REQ-660', row660, true], ['REQ-661', row661, true], ['REQ-662', row662, true]];

const a = lib.args();
// --only REQ-662 limits the rows; --built <asset hash, e.g. Cvo2vtHT> adds a served-hash row (the App must serve the build, CLAUDE.md section 5).
const ROWS = a.only ? ALL_ROWS.filter(([id]) => String(a.only).split(',').includes(id)) : ALL_ROWS;
const out = a.out || '.';
const res = lib.results(out, { walk: 'REQ-658..662', title: 'Review and Runs rows' });
const browser = await lib.launch();
// --only REQ-661[,REQ-662]: walk just these rows. The served index asset is recorded so a walk can be matched to the build (the built name is in dist/index.html).
const only = typeof a.only === 'string' ? a.only.split(',') : null;
const walked = ROWS.filter(([id]) => !only || only.includes(id));
{
  const { context, page } = await lib.openContext(browser, { viewport: 'desktop', theme: 'light' });
  await page.goto(`${lib.APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await lib.settle(page, 2000);
  res.servedAssets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  console.log(`served ${res.servedAssets.join(' ')}`);
  await context.close();
}
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  let opened = null;
  if (a.built) {
    const row = { id: `HASH_${viewport}`, viewport, title: 'served asset hash' };
    try {
      await page.goto(`${lib.APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      const served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((x) => /assets\/index-/.test(x)));
      const want = String(a.built).split(',');
      row.served = served; row.failures = want.every((h) => served.some((x) => x.includes(h))) ? [] : [`served ${served.join(',')} want ${a.built}`];
    } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    row.consoleErrors = []; row.pageErrors = []; row.badResponses = [];
    row.rag = row.failures.length ? 'FAIL' : 'PASS'; if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${row.id} served=${(row.served || []).join(',')} want=${a.built} ${row.failures.join(' | ')}`);
    res.rows.push(row);
  }
  for (const [id, fn, needsReview] of walked) {
    const row = { id: `${id}_${viewport}`, viewport, title: id };
    let m = lib.mark(log);
    try {
      if (needsReview && opened !== 'review') { await openReview(page, a); opened = 'review'; m = lib.mark(log); }
      if (!needsReview) opened = null;
      const f = await fn(page);
      row.failures = [...f]; if (f.pages) row.pages = f.pages;
    } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; opened = null; }
    row.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    Object.assign(row, lib.since(log, m));
    row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    if (id === 'REQ-662') opened = null;
    console.log(`${row.rag} ${row.id} failures=${row.failures.join(' | ')} console=${row.consoleErrors.length} page=${row.pageErrors.length} bad=${row.badResponses.join(',')} ${row.pages || ''}`);
    res.rows.push(row);
  }
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
