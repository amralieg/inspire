// REQ-1234: the Discover wizard disappears on Next at the tree (Classify) step. Walks the wizard as walk585dev R9 does, up to the tree
// step, and records the DOM, console, network and mount/unmount events just before and after each Next, on both viewports.
// Usage: --catalog C --schema S [--reload] (reload the page at the tree step: the wizard must still be open). Never launches a run.
import { appendFileSync, writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { SCREENS } from './rowwalk.mjs';

const a = args(); const out = a.out;
for (const k of ['catalog', 'schema']) if (!a[k]) throw new Error(`--${k} required`);
const res = results(out, { walk: 'req1234-tree-next', catalog: a.catalog, schema: a.schema });
const browser = await launch();
const text = (p) => p.locator('body').innerText();
const PROBE = () => {
  // Installed before any App script: records unmounts of the wizard dialog, hash changes and history calls, with a timestamp.
  const ev = (window.__walkEvents = []);
  const note = (kind, extra) => ev.push({ t: Math.round(performance.now()), kind, hash: location.hash, ...extra });
  window.addEventListener('hashchange', () => note('hashchange'));
  window.addEventListener('popstate', () => note('popstate'));
  for (const fn of ['pushState', 'replaceState']) { const o = history[fn]; history[fn] = function (s, t, u) { note(fn, { url: String(u) }); return o.apply(this, arguments); }; }
  window.addEventListener('error', (e) => note('error', { msg: String(e.message).slice(0, 200) }));
  window.addEventListener('unhandledrejection', (e) => note('rejection', { msg: String(e.reason && e.reason.message || e.reason).slice(0, 200) }));
  const seen = () => !!document.querySelector('[data-wiz-step]');
  let was = false;
  new MutationObserver(() => { const now = seen(); if (now !== was) { note(now ? 'wizard-mounted' : 'wizard-unmounted', { step: document.querySelector('[data-wiz-step]')?.getAttribute('data-wiz-step') || '' }); was = now; } })
    .observe(document, { childList: true, subtree: true });
};
let red = 0;
for (const viewport of SCREENS) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  await page.addInitScript(PROBE);
  const net = [];
  const t0 = Date.now();
  page.on('request', (r) => { if (new URL(r.url()).host === new URL(APP).host) net.push({ t: Date.now() - t0, e: 'req', m: r.method(), p: new URL(r.url()).pathname }); });
  page.on('requestfinished', async (r) => { if (new URL(r.url()).host === new URL(APP).host) net.push({ t: Date.now() - t0, e: 'done', m: r.method(), p: new URL(r.url()).pathname, s: (await r.response())?.status() }); });
  page.on('requestfailed', (r) => { if (new URL(r.url()).host === new URL(APP).host) net.push({ t: Date.now() - t0, e: 'FAILED', m: r.method(), p: new URL(r.url()).pathname, why: r.failure()?.errorText }); });
  const snap = async (tag) => {
    const dom = await page.evaluate(() => ({
      hash: location.hash,
      steps: [...document.querySelectorAll('[data-wiz-step]')].map((e) => e.getAttribute('data-wiz-step')),
      dialogs: document.querySelectorAll('[role=dialog]').length,
      next: [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Next').map((b) => ({ disabled: b.disabled })),
      events: (window.__walkEvents || []).slice(-40),
      body: document.body.innerText.slice(0, 900),
      html: (document.querySelector('[role=dialog]') || document.body).outerHTML.slice(0, 2500),
    })).catch((e) => ({ error: String(e.message).slice(0, 200) }));
    writeFileSync(`${out}/snap_${tag}_${viewport}.json`, JSON.stringify({ dom, console: log.consoleErrors, pageErrors: log.pageErrors, bad: log.badResponses, failed: log.failedRequests, net: net.slice(-60) }, null, 1));
    await page.screenshot({ path: `${out}/shots/${tag}_${viewport}.png` }).catch(() => {});
    return dom;
  };
  const crumb = async (tag) => appendFileSync(`${out}/crumbs_${viewport}.txt`, `${tag} url=${page.url()} steps=${await page.locator('[data-wiz-step]').evaluateAll((l) => l.map((e) => e.getAttribute('data-wiz-step')).join(',')).catch(() => '?')} dialogs=${await page.locator('[role=dialog]').count()}\n`);
  const nextBtn = page.getByRole('button', { name: 'Next', exact: true });
  const next = async () => { for (let k = 0; k < 24 && (await nextBtn.isDisabled()); k++) await page.waitForTimeout(5000); await nextBtn.click(); await settle(page, 2500); };
  const failures = [];
  try {
    await page.goto(`${APP}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).click(); await settle(page, 3000);
    const cb = page.getByRole('checkbox', { name: `${a.catalog}.${a.schema}`, exact: true });
    await cb.scrollIntoViewIfNeeded().catch(() => {});
    await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); await page.waitForTimeout(500); });
    await settle(page, 3000);
    await crumb('data-step-ready'); await snap('0_before_data_next');
    await next(); await crumb('after-data-next');
    for (let i = 0; i < 6; i++) {
      const steps = await page.locator('[data-wiz-step]').evaluateAll((l) => l.map((e) => e.getAttribute('data-wiz-step')));
      await crumb(`loop-${i}`);
      if (!steps.length) { failures.push(`wizard gone before Next #${i}`); break; }
      await snap(`${i + 1}_before_next_on_${steps[0]}`);
      if (a.reload && steps[0] === 'tree') { await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 4000); const back = await snap('1b_after_reload_on_tree'); if (!back.steps || !back.steps.includes('tree')) { failures.push(`wizard gone after a page reload at the tree step (steps=${(back.steps || []).join(',')}, hash=${back.hash})`); break; } }
      await nextBtn.click({ timeout: 25000 }); await settle(page, 2500);
      await crumb(`after-next-${i}`);
      const after = await snap(`${i + 1}_after_next_from_${steps[0]}`);
      if (!after.steps || !after.steps.length) { failures.push(`wizard unmounted after Next on step ${steps[0]}`); break; }
      if (steps[0] === 'domains') break;
    }
  } catch (e) { failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); await snap('error'); }
  const r = { id: `R1234_${viewport}`, viewport, failures, consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses, failedRequests: log.failedRequests };
  r.rag = failures.length ? 'FAIL' : 'PASS'; if (failures.length) red++;
  console.log(`${r.rag} ${r.id} ${failures.join(' | ')}`);
  res.rows.push(r); res.save();
  await context.close();
}
await browser.close();
process.exit(red ? 1 : 0);
