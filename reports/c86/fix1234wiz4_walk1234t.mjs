// REQ-1234: trace of the Discover wizard from the Data step through tree, Links, Filters and Domains to Review, on both viewports.
// Records a Playwright trace (screenshots and snapshots), every App response of 400 or more with its body head, every failed request,
// every main-frame navigation, and before and after each Next: the step, the dialog count, Next's disabled state, which element the
// point at Next's centre hits, and whether the page was reloaded (a window marker set once is gone after a reload).
// Usage: --catalog C --schema S. Never launches a run (it stops at Review).
import { appendFileSync, writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { SCREENS } from './rowwalk.mjs';

const a = args(); const out = a.out;
for (const k of ['catalog', 'schema']) if (!a[k]) throw new Error(`--${k} required`);
const res = results(out, { walk: 'req1234-trace', catalog: a.catalog, schema: a.schema });
const browser = await launch();
let red = 0;
for (const viewport of SCREENS) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const crumbs = `${out}/R9_trace_${viewport}.txt`;
  const note = (line) => appendFileSync(crumbs, `${new Date().toISOString()} ${line}\n`);
  await context.tracing.start({ screenshots: true, snapshots: true });
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) note(`NAVIGATED ${f.url()}`); });
  page.on('response', async (r) => {
    if (r.status() < 400 || new URL(r.url()).host !== new URL(APP).host) return;
    const body = await r.text().catch(() => '');
    note(`HTTP ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname} ${body.slice(0, 300).replace(/\s+/g, ' ')}`);
  });
  page.on('requestfailed', (r) => note(`FAILED ${r.method()} ${new URL(r.url()).pathname} ${r.failure()?.errorText}`));
  const state = async (tag) => note(`${tag} ${await page.evaluate(() => {
    const next = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Next');
    const box = next?.getBoundingClientRect();
    const hit = box ? document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) : null;
    const overlay = document.querySelector('[data-start-wizard]')?.closest('.fixed');
    return JSON.stringify({ url: location.hash, marker: window.__c1234 === 1, steps: [...document.querySelectorAll('[data-wiz-step]')].map((e) => e.getAttribute('data-wiz-step')),
      dialogs: document.querySelectorAll('[role=dialog]').length, dialogTitles: [...document.querySelectorAll('[role=dialog]')].map((d) => (d.getAttribute('aria-labelledby') || '')),
      next: next ? { disabled: next.disabled, hitIsNext: hit === next || Boolean(next.contains(hit)), hit: hit ? `${hit.tagName}.${String(hit.className).slice(0, 60)}` : null } : null,
      overlayInert: overlay ? overlay.inert : null });
  }).catch((e) => `evaluate failed: ${String(e.message).slice(0, 120)}`)}`);
  const m = mark(log);
  const r = { id: `R9_${viewport}`, viewport, title: 'REQ-1234: Next walks tree, Links, Filters, Domains to Review and the wizard stays open', failures: [] };
  try {
    await page.goto(`${APP}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.evaluate(() => { window.__c1234 = 1; });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const nextBtn = () => page.getByRole('button', { name: 'Next', exact: true });
    const next = async (tag) => {
      for (let k = 0; k < 24 && (await nextBtn().isDisabled()); k++) await page.waitForTimeout(5000);
      await state(`before-${tag}`);
      await nextBtn().click();
      await settle(page, 2500);
      await state(`after-${tag}`);
    };
    await next('start');
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('path'); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).click(); await settle(page, 3000);
    const cb = page.getByRole('checkbox', { name: `${a.catalog}.${a.schema}`, exact: true });
    await cb.scrollIntoViewIfNeeded().catch(() => {});
    await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); });
    await settle(page, 3000);
    for (const s of ['data', 'tree', 'links', 'filters', 'domains']) {
      if (s === 'tree') {
        // Classify step: the fixture tables are all dev_* copies, so the App excludes them; include them so Next unlocks (harness fix, REQ-1234).
        const out = page.locator('[data-tree-list=out]');
        await out.getByRole('button', { name: 'Select all', exact: true }).click(); await settle(page, 500);
        await out.getByRole('button', { name: 'Include selected', exact: true }).click(); await settle(page, 1500);
        await state('classify-included');
      }
      await next(s);
    }
    await state('end');
    if (!(await page.locator('[data-start-wizard]').count())) r.failures.push('the wizard is not open at the end');
    if (!(await page.evaluate(() => window.__c1234 === 1))) r.failures.push('the page was reloaded during the walk');
    if (!(await page.locator('[data-wiz-start]').count())) r.failures.push('Review (Start button) not reached');
  } catch (e) {
    await state('error');
    r.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`);
  }
  writeFileSync(`${out}/R9_body_${viewport}.txt`, await page.locator('body').innerText().catch((e) => String(e)));
  r.shot = `shots/R9_${viewport}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  await context.tracing.stop({ path: `${out}/R9_trace_${viewport}.zip` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
  if (r.rag !== 'PASS') red++;
  console.log(`${r.rag} ${r.id} failures=${r.failures.join(' | ')} console=${r.consoleErrors.length} bad=${r.badResponses.join(',')}`);
  res.rows.push(r); res.save();
  await context.close();
}
await browser.close();
process.exit(red ? 1 : 0);
