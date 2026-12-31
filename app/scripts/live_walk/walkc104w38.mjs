// c104w38r1: installed-build walk of REQ-504, REQ-511, REQ-513, REQ-519, REQ-523 on the built-in demo run (showcase) at 1440x900 and 1280x800.
// Usage: no args. One row per REQ and viewport, screenshot shots/<REQ>_<vp>.png, console/page/4xx-5xx per row.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'c104w38r1' });
const browser = await launch();
const DEMO = process.env.C104_DEMO || 'kinds-retail';
const dump = async (page, name) => writeFileSync(`${a.out}/${name}.txt`, (await page.locator('body').innerText()).slice(0, 4000));

const rows = {
  async 'REQ-504'(page, f) {
    await page.goto(`${APP}/#/demo/${DEMO}/review`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    const list = page.getByRole('tablist', { name: 'Results sections' });
    await list.getByRole('tab').first().waitFor({ timeout: 30000 }).catch(() => f.push('Results tablist not shown'));
    const names = await list.getByRole('tab').allInnerTexts().catch(() => []);
    const tabs = await list.getByRole('tab').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top }; })).catch(() => []);
    const vw = await page.evaluate(() => document.documentElement.clientWidth);
    if (tabs.length) {
      const l = Math.min(...tabs.map((t) => t.l)), r = Math.max(...tabs.map((t) => t.r));
      if (Math.abs((l + r) / 2 - vw / 2) > 40) f.push(`tabs not centred: centre ${(l + r) / 2} vs ${vw / 2}`);
      if (r - l > vw * 0.6) f.push(`tabs full width ${r - l} of ${vw}`);
      const listTop = await page.getByRole('region', { name: 'Use case list' }).evaluate((e) => e.getBoundingClientRect().top).catch(() => 1e9);
      if (Math.min(...tabs.map((t) => t.t)) >= listTop) f.push('tabs are not above the use case list');
    }
    // The Assets view was removed on purpose (C28, REQ-568, ResultsNav.jsx): Use cases and Overview are the two tabs.
    if (names.length !== 2) f.push(`expected 2 tabs (Use cases, Overview); tabs=${names.join('|')}`);
    await dump(page, `REQ-504_tabs_${f.viewport}`); return `tabs=${names.join('|')} centre/vw=${tabs.length ? 'measured' : 'none'}`;
  },
  async 'REQ-511'(page, f) {
    await page.goto(`${APP}/#/demo/${DEMO}/monitor`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    const mon = (await page.locator('body').innerText()).length;
    if (mon < 50) f.push('Monitor (runs) page empty');
    const ov1 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.goto(`${APP}/#/demo/${DEMO}/review`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    const rev = (await page.locator('body').innerText()).length;
    if (rev < 50) f.push('Review page empty');
    const ov2 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (ov1 > 2 || ov2 > 2) f.push(`horizontal overflow monitor=${ov1} review=${ov2}`);
    const ring = await page.locator('[data-scroll-progress], [data-scroll-ring]').evaluateAll((l) => l.filter((e) => getComputedStyle(e).display !== 'none').length).catch(() => -1);
    return `monitorChars=${mon} reviewChars=${rev} overflow=${ov1}/${ov2} visibleScrollRing=${ring}`;
  },
  async 'REQ-513'(page, f) {
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
    const body = await page.locator('body').innerText();
    if (/Option [ABC]\b|wireframe/i.test(body)) f.push('layout option picker text on Start page');
    const picker = await page.locator('[data-layout],[data-start-layout],[data-start-variant],[data-wireframe]').count();
    if (picker) f.push(`layout/variant markers on Start page: ${picker}`);
    if (body.length < 50) f.push('Start page empty');
    await dump(page, `REQ-513_start_${f.viewport}`);
    const ow = await page.evaluate(() => { const m = document.querySelector('main') || document.body; return Math.round(m.getBoundingClientRect().width); });
    return `startChars=${body.length} mainWidth=${ow}`;
  },
  async 'REQ-519'(page, f) {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
    const body = await page.locator('body').innerText();
    if (/semunity/i.test(body)) f.push('Semunity text on the Inspire home page');
    return 'owner=Semunity (ledger REQ-519-fix); Inspire home has no Semunity surface';
  },
  async 'REQ-523'(page, f) {
    await page.goto(`${APP}/#/demo/${DEMO}/review`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    if (/order follows the value|Refine its score|Refined from/i.test(body)) f.push('score-refine banner or Undo text shown');
    const apply = await page.getByRole('button', { name: /^(Apply|Keep)$/ }).count();
    if (apply) f.push(`Apply/Keep buttons present: ${apply}`);
    const served = await page.evaluate(async () => {
      const html = await (await fetch('/')).text();
      const files = [...new Set([...html.matchAll(/assets\/[\w.-]+\.js/g)].map((m) => m[0]))];
      let hit = 0; for (const f of files) { const t = await (await fetch('/' + f)).text(); if (/order follows the value|Refined from/.test(t)) hit++; }
      return { files, hit };
    });
    if (served.hit) f.push(`served bundle still contains refine text in ${served.hit} files`);
    return `bundleFiles=${served.files.join(',')} refineHits=${served.hit} applyKeepButtons=${apply}`;
  },
};

let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  for (const [req, fn] of Object.entries(rows)) {
    const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
    const row = { id: `${req}_${viewport}`, viewport, req };
    const f = []; f.viewport = viewport;
    try { row.evidence = await fn(page, f); } catch (e) { f.push(`harness: ${String(e.message).split('\n')[0].slice(0, 250)}`); }
    row.failures = [...f];
    row.shot = `shots/${req}_${viewport}.png`;
    await page.screenshot({ path: `${a.out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
    Object.assign(row, log);
    row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${row.id} ${row.evidence || ''} failures=${row.failures.join(' | ')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')}`);
    res.rows.push(row);
    await context.close();
  }
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
