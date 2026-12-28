// REQ-657..660 live walk on an installed build, in the demo review (no App-launched run needed), at 1440x900 and 1280x800.
// 657 Overview: executive summary first, then the figures, then the value map; no use-case table, no Suggested build order, no Download Excel there; Download Excel is on the Use cases tab.
// 658 Use cases: no sort tiles, primary filters inline, six under Advanced, sortable heads carry markers.
// 659 Review header: the Discovery cost figure is a button that opens the hours (the demo review shows the run header).
// 660 Overview and Use cases show no stages checklist (Setup, Understand the business, ...).
// Prints ASSETS (the served js/css names) so the walker can compare them with the installed bundle. Shots: shots/REQ-<n>_<viewport>.png.
import * as lib from './walklib.mjs';

const ADVANCED = ['Technique', 'Kind', 'Quality', 'Databricks AI instruction', 'MVP', 'Value'];
const fail = (f, cond, why) => { if (!cond) f.push(why); return !!cond; };
const nav = (page) => page.getByRole('navigation', { name: 'Results sections' });
const tab = (page, name) => nav(page).getByRole('tab', { name: new RegExp(`^${name}\\b`) });
const visible = (page, name) => page.getByRole('combobox', { name, exact: true }).evaluateAll((els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0).length);

async function openDemo(page) {
  await page.goto(`${lib.APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await lib.settle(page, 3000);
  await page.getByRole('button', { name: /Get Started/ }).first().click({ timeout: 30000 });
  await page.waitForTimeout(4000);
  await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 20000 });
  await page.waitForTimeout(3000);
  await page.goto(page.url().split('#')[0] + '#/results', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
  await lib.settle(page, 1500);
  console.log('ASSETS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => (e.src || e.href).split('/').pop()).filter((n) => /\.(js|css)$/.test(n)))));
}

async function row657(page) {
  const f = [];
  await tab(page, 'Overview').click();
  await page.locator('[data-executive-summary]').waitFor({ timeout: 30000 }).catch(() => f.push('executive summary did not show on Overview'));
  await page.waitForTimeout(1500);
  const tops = await page.evaluate(() => ['[data-executive-summary]', 'section[aria-label="Figures of this run"]', '[data-value-map]']
    .map((sel) => { const el = document.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : null; }));
  fail(f, tops.every((y) => y != null), `summary, figures and value map must all show on Overview: tops ${tops}`);
  fail(f, tops.every((y) => y != null) && tops[0] < tops[1] && tops[1] < tops[2], `order is not summary < figures < graph: tops ${tops}`);
  fail(f, (await page.locator('[data-overview-table]').count()) === 0, 'an All use cases table shows on Overview');
  fail(f, (await page.locator('[data-value-run-panel] table, [data-value-row]').count()) === 0, 'a per-use-case value table shows on Overview');
  fail(f, (await page.getByText('Suggested build order').count()) === 0, 'Suggested build order shows on Overview');
  fail(f, (await page.getByRole('button', { name: /Download Excel/ }).count()) === 0, 'Download Excel still shows on Overview');
  const figs = await page.getByRole('region', { name: 'Figures of this run' }).innerText().catch(() => '');
  console.log('FIGURES', JSON.stringify(figs.replace(/\s+/g, ' ').slice(0, 300)));
  await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/_657_overview.png` }).catch(() => {});
  await tab(page, 'Use cases').click();
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 });
  fail(f, (await page.getByRole('button', { name: /Download Excel/ }).count()) >= 1, 'Download Excel is not on the Use cases tab');
  return f;
}

async function row658(page) {
  const f = [];
  await tab(page, 'Use cases').click();
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 });
  const top = (await page.locator('[data-use-case-row]').first().boundingBox()).y;
  fail(f, (await page.getByRole('radiogroup', { name: 'Sort' }).count()) === 0, 'a Sort radio group is still shown');
  const boxes = await page.evaluate((t) => [...document.querySelectorAll('[role="radio"], [data-sort-tile], [data-sort]')].filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= t).map((e) => e.textContent.trim().slice(0, 30)), top);
  fail(f, boxes.length === 0, `sort tiles above the use cases: ${boxes.join(',')}`);
  const stats = await page.locator('[data-stat]').evaluateAll((els, t) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= t).length, top);
  fail(f, stats >= 1, 'no primary filter shows above the rows');
  for (const n of ADVANCED) fail(f, (await visible(page, n)) === 0, `${n} filter is shown before Advanced is opened`);
  const adv = page.getByRole('button', { name: /^Advanced/ });
  fail(f, (await adv.count()) === 1, 'there is not exactly one Advanced button');
  if ((await adv.count()) === 1) {
    await adv.click(); await page.waitForTimeout(400);
    for (const n of ADVANCED) fail(f, (await visible(page, n)) === 1, `${n} filter does not show once Advanced is open`);
    await adv.click(); await page.waitForTimeout(300);
  }
  const heads = await page.locator('[data-sort-head]').count(); const marks = await page.locator('[data-sort-marker]:visible').count();
  fail(f, heads >= 1 && marks >= heads, `sortable heads ${heads}, visible sort markers ${marks}`);
  console.log('SORT', JSON.stringify({ heads, marks, stats }));
  return f;
}

async function row659(page) {
  const f = [];
  await page.evaluate(() => window.scrollTo(0, 0));
  const box = page.locator('[data-consultant-saved]');
  if (!(await box.count())) { f.push('no discovery cost figure ([data-consultant-saved]) on the review'); return f; }
  const open = box.first().locator('button[data-consultant-open]');
  fail(f, (await open.count()) === 1, 'the discovery cost figure is not a button');
  if ((await open.count()) === 1) {
    await open.scrollIntoViewIfNeeded();
    fail(f, (await open.getAttribute('aria-expanded')) === 'false', 'figure starts expanded');
    await open.click(); await page.waitForTimeout(500);
    fail(f, (await open.getAttribute('aria-expanded')) === 'true', 'the figure does not expand on click');
    fail(f, (await box.first().locator('input').count()) > 0, 'no hours shown under the figure');
    console.log('COST', JSON.stringify((await box.first().innerText()).replace(/\s+/g, ' ').slice(0, 200)));
  }
  return f;
}

async function row660(page) {
  const f = [];
  const stepper = page.locator('[data-run-stepper]');
  for (const name of ['Use cases', 'Overview']) {
    await tab(page, name).click(); await page.waitForTimeout(1500);
    fail(f, (await stepper.count()) === 0, `stages checklist shows on ${name}`);
    const t = await page.locator('body').innerText();
    fail(f, !(/Understand the business/i.test(t) && /\bSetup\b/.test(t)), `${name} text lists the stage names (Setup, Understand the business)`);
  }
  return f;
}

const ROWS = [['REQ-657', row657, 'Overview'], ['REQ-658', row658, 'Use cases'], ['REQ-659', row659, 'Use cases'], ['REQ-660', row660, 'Overview']];
const a = lib.args();
const out = a.out || '.';
const res = lib.results(out, { walk: 'REQ-657..660', title: 'Overview, Use cases, Review header' });
const browser = await lib.launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  let opened = false;
  for (const [id, fn] of ROWS) {
    const row = { id: `${id}_${viewport}`, viewport, title: id };
    let m = lib.mark(log);
    try {
      if (!opened) { await openDemo(page); opened = true; m = lib.mark(log); }
      row.failures = [...(await fn(page))];
    } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; opened = false; }
    row.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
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
