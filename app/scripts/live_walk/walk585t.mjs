// REQ-585 items 8 and 9 on the live wizard (rows R8A dev badge, R8B dev pick kept with a warning, R9 labelling progress n of N).
// Usage: --catalog C --schema S [--launch] (launch on each viewport; the caller cancels the runs). Both screens 1440x900 and 1280x800.
import { appendFileSync, writeFileSync } from 'node:fs';
import { expect } from 'playwright/test';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { SCREENS } from './rowwalk.mjs';
import { devPickFailures, labelProgress, waitEnabled } from './devWarnings.mjs';

const a = args(); const out = a.out;
for (const k of ['catalog', 'schema']) if (!a[k]) throw new Error(`--${k} required`);
const res = results(out, { walk: 'req585s-trace', catalog: a.catalog, schema: a.schema });
const browser = await launch();
const text = (p) => p.locator('body').innerText();
let red = 0;
{ // install proof: setup wizard skipped (defaults endpoint) and served asset hash = build
  const h = { Authorization: `Bearer ${process.env.WALK_TOKEN}` };
  const d = await fetch(`${APP}/api/defaults`, { headers: h }); const dj = await d.text();
  const idx = await (await fetch(`${APP}/`, { headers: h })).text();
  const served = [...idx.matchAll(/assets\/(index-[\w-]+\.(?:js|css))/g)].map((m) => m[1]);
  writeFileSync(`${out}/install_proof.txt`, `defaults status=${d.status}\n${dj.slice(0, 800)}\nserved=${served.join(',')}\nbuild=${a.hash || '?'}\n`);
  const ok = d.status === 200 && /"envSkipsSetupWizard"\s*:\s*true/.test(dj) && (!a.hash || a.hash.split(',').every((x) => served.includes(x)));
  console.log(`${ok ? 'PASS' : 'FAIL'} INSTALL envSkipsSetupWizard+hash served=${served.join(',')}`);
  res.rows.push({ id: 'INSTALL', rag: ok ? 'PASS' : 'FAIL', failures: ok ? [] : ['see install_proof.txt'], consoleErrors: [], pageErrors: [], badResponses: [] }); res.save(); if (!ok) red++;
}
for (const [vi, viewport] of SCREENS.entries()) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  // REQ-1234: Playwright trace of the whole viewport, plus an event log of loads, navigations and 401s with timestamps (the wizard must survive a sign-in reload).
  await context.tracing.start({ screenshots: true, snapshots: true, sources: false });
  const ev = (t) => appendFileSync(`${out}/events_${viewport}.txt`, `${new Date().toISOString()} ${t}\n`);
  page.on('load', () => ev(`load ${page.url()}`));
  page.on('framenavigated', (f) => { if (f === page.mainFrame()) ev(`navigated ${f.url()}`); });
  page.on('response', (r) => { if (r.status() === 401) ev(`401 ${r.request().method()} ${new URL(r.url()).pathname}`); });
  page.on('requestfailed', (r) => ev(`requestfailed ${r.method()} ${new URL(r.url()).pathname} ${r.failure()?.errorText}`));
  // next(): wait (30 s) until Next is enabled, then click; a disabled Next fails here with the Playwright reason, never a silent click.
  const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await expect(b).toBeEnabled({ timeout: 30000 }); await b.click(); await settle(page, 2500); };
  async function row(id, title, fn) {
    const m = mark(log); const r = { id: `${id}_${viewport}`, viewport, title, failures: [] };
    try { r.failures = (await fn()) || []; } catch (e) { r.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    r.rag = !r.failures.length && !r.consoleErrors.length && !r.pageErrors.length && !r.badResponses.length ? 'PASS' : 'FAIL';
    if (r.rag !== 'PASS') red++;
    console.log(`${r.rag} ${r.id} failures=${r.failures.join(' | ')} console=${r.consoleErrors.length} bad=${r.badResponses.join(',')}`);
    res.rows.push(r); res.save();
  }
  await page.goto(`${APP}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
  await next();
  if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
  await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
  await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
  await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).waitFor({ timeout: 120000 });
  await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).click(); await settle(page, 3000);
  await row('R8A_devbadge', 'REQ-585 item 8: a dev-looking schema row shows the Dev badge', async () => {
    const f = [];
    const line = page.locator('[data-grid-name]', { hasText: new RegExp(`^${a.schema}$`) }).locator('xpath=..');
    await line.first().waitFor({ timeout: 90000 }).catch(() => {});
    if (!(await line.count())) return [`schema row ${a.schema} not listed`];
    if (!(await line.locator('[data-wiz-dev-warning]').count())) f.push(`no [data-wiz-dev-warning] badge on schema row ${a.schema}`);
    return f;
  });
  await row('R8B_devpick', 'REQ-585 item 8: ticking the dev-looking schema keeps it, with a warning that names it', async () => {
    const cb = page.getByRole('checkbox', { name: `${a.catalog}.${a.schema}`, exact: true });
    await cb.scrollIntoViewIfNeeded().catch(() => {});
    await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); await page.waitForTimeout(500); });
    await settle(page, 3000);
    const warn = await page.locator('[data-wiz-selection-warning]').first().innerText().catch(() => '');
    const nextEnabled = await waitEnabled(async () => !(await page.getByRole('button', { name: 'Next', exact: true }).isDisabled()));
    writeFileSync(`${out}/R8B_${viewport}.txt`, `${warn}\nnextEnabled=${nextEnabled}\n${(await text(page)).slice(0, 1500)}`);
    return devPickFailures(warn, a.schema, nextEnabled);
  });
  if (a.launch) {
    await row('R9_progress', 'REQ-585 item 9: Start shows "Labelling tables: n of N tables" while the launch is pending', async () => {
      let stage = 'next';
      const dump = async (why) => writeFileSync(`${out}/R9_dom_${viewport}.txt`, `stage=${stage} why=${why}\nurl=${page.url()}\nstart: ${await page.locator('[data-wiz-start]').evaluateAll((l) => l.map((e) => `disabled=${e.disabled} text=${e.innerText}`).join(';')).catch((e) => String(e))}\ncheckboxes: ${await page.getByRole('checkbox').evaluateAll((l) => l.map((e) => `${e.getAttribute('aria-label') || e.name || ''}=${e.checked}/${e.disabled}`).join(' | ')).catch((e) => String(e))}\n${(await text(page)).slice(0, 2500)}`);
      try {
        const crumb = async (tag) => appendFileSync(`${out}/R9_crumbs_${viewport}.txt`, `${tag} url=${page.url()} wizStep=${await page.locator('[data-wiz-step]').evaluateAll((l) => l.map((e) => e.getAttribute('data-wiz-step')).join(',')).catch(() => '?')} nextBtn=${await page.getByRole('button', { name: 'Next', exact: true }).count()} dialog=${await page.locator('[role=dialog]').count()}\n`);
        // R9 sets up its own selection (does not rely on R8B's tick): pick the fixture schema's tables here.
        stage = 'select'; const own = page.getByRole('checkbox', { name: `${a.catalog}.${a.schema}`, exact: true });
        await own.scrollIntoViewIfNeeded().catch(() => {});
        if (!(await own.isChecked())) await own.check({ timeout: 10000 }).catch(async () => { await own.evaluate((e) => e.click()); });
        await expect(own).toBeChecked({ timeout: 10000 });
        await crumb('before-next-1');
        for (const s of ['Classify', 'Links', 'Filters', 'Domains', 'Review']) { stage = `next->${s}`; await next(); await crumb(`after-${stage}`); }
        await page.waitForTimeout(5000);
        stage = 'deselect-all'; await page.getByRole('button', { name: 'Deselect all', exact: true }).click({ timeout: 3000 }).catch(() => {});
        stage = 'tick-run'; await page.getByRole('checkbox', { name: /^Run / }).first().check();
        stage = 'start-click';
        await page.locator('[data-wiz-start]').click();
      } catch (e) { await dump(String(e.message).split('\n')[0]); throw e; }
      const seen = [];
      for (let k = 0; k < 120 && !/#\/monitor\/\d+/.test(page.url()); k++) {
        const p = labelProgress(await text(page)); if (p) seen.push(`${p.done}/${p.total}`);
        await page.waitForTimeout(500);
      }
      const m = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url());
      writeFileSync(`${out}/R9_progress.txt`, `session=${m?.[1]} run=${m?.[2]}\nprogress seen: ${[...new Set(seen)].join(' ')}`);
      const f = [];
      if (!m) f.push('no Monitor URL after Start');
      if (!seen.length) f.push('"Labelling tables: n of N tables" never shown while the launch was pending (polled every 0.5 s)');
      return f;
    });
  }
  await context.tracing.stop({ path: `${out}/trace_${viewport}.zip` }).catch(() => {});
  await context.close();
}
await browser.close();
process.exit(red ? 1 : 0);
