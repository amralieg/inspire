// REQ-634: build one MVP (small scope, Dashboard and Alert on) through the Build MVP wizard of a finished Discover session.
// Args: --session <id> [--final <regex of the last button>]. Dumps every wizard step to steps/NN.txt and the page after the click to after.txt.
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
const res = results(out, { walk: 'buildmvp', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const { page, log } = ctx;
mkdirSync(`${out}/steps`, { recursive: true });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dlg = page.locator('[role=dialog]');
const row = { id: 'B01_build', title: 'Build MVP: small scope, Dashboard and Alert on' };
const m = mark(log);
try {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
  await page.getByRole('button', { name: /Build MVP/ }).first().click(); await settle(page, 3000);
  await dlg.first().waitFor({ timeout: 30000 });
  await page.locator('[aria-current="step"]').first().waitFor({ timeout: 120000 }); await settle(page, 3000);
  const final = new RegExp(a.final || '^(All Good, Build it Now|Build|Build MVP|Build now|Start build|Build the MVP|Start Use Case MVP with Genie)$', 'i');
  let clicked = false; let prev = '';
  for (let i = 0; i < 14 && !clicked; i++) {
    for (const c of await dlg.first().getByRole('checkbox').all()) {
      const n = (await c.getAttribute('aria-label').catch(() => '')) || (await c.evaluate((e) => (e.closest('label') || e.parentElement).innerText).catch(() => ''));
      if (/dashboard|alert/i.test(n) && !(await c.isChecked().catch(() => true))) await c.check().catch(() => {});
    }
    const em = dlg.first().getByRole('textbox', { name: /email recipients/i });
    if (a.email && await em.count() && !(await em.first().inputValue())) { await em.first().fill(String(a.email)); await page.waitForTimeout(500); }
    const t = await dlg.first().innerText();
    if (t === prev && i > 0) { row.error = `step ${i} did not advance: ${(await dlg.first().locator('[role=alert],.text-red-700,[class*=error]').allInnerTexts().catch(() => [])).join(' / ').slice(0, 200)}`; break; }
    prev = t;
    writeFileSync(`${out}/steps/${String(i).padStart(2, '0')}.txt`, t);
    await page.screenshot({ path: `${out}/steps/${String(i).padStart(2, '0')}.png` }).catch(() => {});
    const fin = dlg.first().getByRole('button', { name: final });
    if (/Step 4 of 4/.test(t)) for (let w = 0; w < 40 && !(await fin.count() && await fin.first().isEnabled()); w++) await page.waitForTimeout(3000);
    writeFileSync(`${out}/steps/${String(i).padStart(2, '0')}_buttons.txt`, (await dlg.first().getByRole('button').allInnerTexts()).join(' | '));
    if (await fin.count() && await fin.first().isEnabled()) { await fin.first().click(); clicked = true; break; }
    const next = dlg.first().getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 40 && (await next.count()) && (await next.first().isDisabled()); w++) await page.waitForTimeout(3000);
    if (!(await next.count()) || await next.first().isDisabled()) { row.error = `stuck at step ${i}`; break; }
    await next.first().click(); await settle(page, 2500);
  }
  if (clicked) {
    for (let k = 0; k < 20; k++) { await page.waitForTimeout(10000); const t = await page.locator('body').innerText(); writeFileSync(`${out}/after.txt`, t); if (/https:\/\/[^\s]*databricksapps\.com/.test(t) && !/Building|Queued|Starting/i.test(t)) break; }
  }
} catch (e) { row.error = String(e.message).split('\n')[0].slice(0, 300); }
row.shot = 'shots/B01_build.png'; mkdirSync(`${out}/shots`, { recursive: true });
await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
Object.assign(row, since(log, m));
row.rag = row.error || row.consoleErrors.length || row.pageErrors.length || row.badResponses.length ? 'FAIL' : 'PASS';
res.rows.push(row); res.save(); note(`${row.rag} ${row.error || ''}`);
await browser.close();
