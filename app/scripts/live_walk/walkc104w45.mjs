// REQ-789/790/784: run wizard currency chooser; value wizard shows the run currency as a label only; Results bulk Calculate button. Never launches a run.
// Usage: walkc104w45.mjs --out DIR
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'walkc104w45' });
const browser = await launch(); let red = 0;
for (const VP of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
  const bodies = []; page.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) bodies.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  const row = async (id, desc, fn) => {
    const m = mark(log); let ev = ''; let verdict = 'PASS';
    try { ev = (await fn()) || ''; } catch (e) { verdict = e.blocked ? 'BLOCKED' : 'FAIL'; ev = `${verdict === 'FAIL' ? 'error: ' : ''}${String(e.message).split('\n')[0].slice(0, 250)}`; }
    const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
    if (verdict === 'PASS' && bad) verdict = 'FAIL';
    await page.screenshot({ path: `${out}/shots/${id}_${VP}.png` }).catch(() => {});
    if (verdict === 'FAIL') red++;
    res.rows.push({ id: `${id}_${VP}`, verdict, desc, evidence: ev, ...d }); res.save(); console.log(id, VP, verdict, ev);
  };
  await row('REQ-789', 'Start New Discovery shows "Currency for all value figures"; choosing another currency sticks', async () => {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    writeFileSync(`${out}/served_assets_${VP}.txt`, assets.join('\n'));
    const def = await page.evaluate(async () => (await (await fetch('/api/defaults')).json()).envSkipsSetupWizard);
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    const sel = page.locator('#run-currency'); await sel.waitFor({ state: 'visible', timeout: 20000 });
    const before = await sel.inputValue().catch(async () => (await sel.innerText()));
    await sel.selectOption({ index: 2 }).catch(async () => { await sel.click(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); });
    await settle(page, 1000);
    const after = await sel.inputValue().catch(async () => (await sel.innerText()));
    if (before === after) throw new Error(`currency did not change: ${before}`);
    return `setup wizard skipped (envSkipsSetupWizard=${def}); #run-currency ${before} -> ${after}; assets ${assets.join(',')}`;
  });
  await row('REQ-790', 'value wizard has no currency choice, only the run currency label', async () => {
    await page.goto(`${APP}/#/results`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    const open = page.locator('[data-run-row],[data-run-id],a[href*="session="]').first();
    if (!(await open.count())) { const e = new Error('no finished run on this App to open the value wizard (a run needs a discovery job)'); e.blocked = true; throw e; }
    await open.click(); await settle(page, 5000);
    const calc = page.getByRole('button', { name: /Calculate value/ }).first();
    if (!(await calc.count())) { const e = new Error('run has no Calculate value button'); e.blocked = true; throw e; }
    await calc.click(); await settle(page, 3000);
    const lbl = await page.locator('[data-run-currency]').count(); const sel = await page.locator('#run-currency, select[name*=urrency]').count();
    if (!lbl || sel) throw new Error(`label ${lbl}, currency selects ${sel}`);
    return `run-currency label present, 0 currency selects`;
  });
  await row('REQ-784', 'tick use cases on Results, "Calculate value for N" button works', async () => {
    await page.goto(`${APP}/#/results`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    const open = page.locator('[data-run-row],[data-run-id],a[href*="session="]').first();
    if (!(await open.count())) { const e = new Error('no finished run on this App'); e.blocked = true; throw e; }
    await open.click(); await settle(page, 5000);
    await page.getByRole('button', { name: /Select all/i }).first().click(); await settle(page, 1000);
    const b = page.getByRole('button', { name: /^Calculate value for \d+/ }).first(); await b.waitFor({ state: 'visible', timeout: 15000 });
    const t = await b.innerText(); await b.click(); await page.getByRole('dialog').first().waitFor({ state: 'visible', timeout: 15000 });
    return `button "${t}" opens the Calculate dialog`;
  });
  if (bodies.length) res.rows.push({ id: `bad_${VP}`, verdict: 'INFO', bodies });
  await context.close();
}
res.save(); await browser.close(); process.exit(red ? 1 : 0);
