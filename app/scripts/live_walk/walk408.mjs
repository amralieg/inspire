// walk408 (REQ-406 REQ-407 REQ-408 REQ-409 REQ-1285 ISS-C85-02): a 403 run check with grants at the wizard Data step opens Permission Required.
// Usage: --tables cat.schema.t1,cat.schema.t2 (tables the walk identity cannot read). The expected 403 on /api/run/check is not counted as a bad response.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = TABLES[0].split('.');
const res = results(out, { walk: 'walk408', tables: TABLES });
const browser = await launch();
const sleep = (p, ms) => p.waitForTimeout(ms);
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const facts = { viewport };
  const rows = {};
  let err = '';
  try {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    facts.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    await next.click(); await settle(page, 2000);
    await page.locator('[data-wiz-path=discover]').click();
    await next.click(); await settle(page, 2000);
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 20000 });
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(page, 3000);
    const checkResp = page.waitForResponse((r) => r.url().includes('/api/run/check'), { timeout: 60000 }).catch(() => null);
    for (const t of TABLES) {
      const cb = page.getByRole('checkbox', { name: t, exact: true });
      await cb.scrollIntoViewIfNeeded().catch(() => {});
      await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); await sleep(page, 500); });
    }
    const r = await checkResp; facts.checkStatus = r ? r.status() : null;
    if (r) { try { const b = await r.json(); facts.checkHasPermissions = Array.isArray(b.permissions) && b.permissions.length > 0; facts.checkBodyKeys = Object.keys(b); facts.checkBody = JSON.stringify(b).slice(0, 700); } catch (e) { facts.checkBody = 'unreadable ' + String(e.message).slice(0, 100); } }
    facts.shownKey = await page.evaluate(() => sessionStorage.getItem('inspire.permissionStatementsShown'));
    facts.bundleHasFix = await page.evaluate(async () => { const js = [...document.querySelectorAll('script[src]')].map((e) => e.src); const t = (await Promise.all(js.map((u) => fetch(u).then((x) => x.text()).catch(() => '')))).join(''); return /body\?\.permissions/.test(t); });
    const dlg = page.locator('[data-permission-dialog]');
    facts.dialogOpen = await dlg.first().waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false);
    await settle(page, 1500);
    facts.nextDisabledBehind = await next.isDisabled().catch(() => null);
    // REQ-406: the Permission Required dialog opens with a Request access button
    facts.title = facts.dialogOpen ? await page.locator('#permission-required-title').first().innerText().catch(() => '') : '';
    facts.requestBtn = facts.dialogOpen ? await dlg.locator('[data-request-access]').count() : 0;
    await page.screenshot({ path: `${out}/shots/REQ-406_${viewport}.png` });
    // REQ-407 / REQ-408: Advanced holds the GRANT SQL with a Copy button; the grants are schema level
    if (facts.dialogOpen) {
      const adv = dlg.locator('[data-permission-advanced]');
      if (await adv.count()) { const open = await adv.first().evaluate((e) => e.open); if (!open) await adv.first().locator('summary').first().click(); await sleep(page, 800); }
      facts.copyBtn = await dlg.getByRole('button', { name: /^Copy$|^Copied$/ }).count();
      const stmts = await dlg.locator('[data-permission-statements]').allInnerTexts().catch(() => []);
      const boxText = await dlg.locator('[data-permission-box]').first().innerText().catch(() => '');
      facts.sql = (stmts.join('\n') || boxText).slice(0, 600);
      facts.schemaLevel = /GRANT SELECT ON SCHEMA/i.test(facts.sql) && !/ON TABLE/i.test(facts.sql);
      facts.tableLines = TABLES.filter((t) => facts.sql.includes(t.split('.').pop()) && /ON TABLE/i.test(facts.sql)).length;
    }
    await page.screenshot({ path: `${out}/shots/REQ-407_${viewport}.png` });
    await page.screenshot({ path: `${out}/shots/REQ-408_${viewport}.png` });
    // REQ-409 / REQ-1285: close the dialog; the wizard stays usable (Cancel / Back) and does not hang
    if (facts.dialogOpen) {
      await dlg.getByRole('button', { name: /close|cancel|^ok$/i }).first().click().catch(() => page.keyboard.press('Escape'));
      await sleep(page, 1000);
      facts.dialogClosed = (await dlg.count()) === 0;
      facts.wizardStillOpen = (await page.locator('[data-wiz-step=data]').count()) > 0;
      facts.backEnabled = await page.getByRole('button', { name: 'Back', exact: true }).isEnabled().catch(() => null);
      facts.note = (await page.locator('[data-data-access-note]').innerText().catch(() => '')).slice(0, 300);
    }
    await page.screenshot({ path: `${out}/shots/REQ-409_${viewport}.png` });
    await page.screenshot({ path: `${out}/shots/REQ-1285_${viewport}.png` });
  } catch (e) { err = String(e.message).split('\n')[0].slice(0, 300); await page.screenshot({ path: `${out}/shots/ERR_${viewport}.png` }).catch(() => {}); }
  const bad = log.badResponses.filter((b) => !/403 POST \/api\/run\/check/.test(b));
  const clean = !log.pageErrors.length && !bad.length && !log.consoleErrors.filter((c) => !/403/.test(c)).length;
  const verdict = {
    'REQ-406': facts.dialogOpen && /Permission Required/.test(facts.title) && facts.requestBtn > 0,
    'REQ-407': facts.dialogOpen && facts.copyBtn > 0 && /GRANT/.test(facts.sql || ''),
    'REQ-408': facts.dialogOpen && !!facts.schemaLevel && facts.tableLines === 0,
    'REQ-409': facts.dialogOpen && facts.checkHasPermissions === true && facts.dialogClosed === true && facts.wizardStillOpen === true,
    'REQ-1285': facts.checkStatus === 403 && facts.dialogOpen && facts.wizardStillOpen === true,
  };
  for (const [id, ok] of Object.entries(verdict)) {
    const rag = ok && clean && !err ? 'PASS' : 'FAIL'; if (rag !== 'PASS') red++;
    res.rows.push({ id: `${id}_${viewport}`, viewport, rag, error: err, facts, consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses });
    console.log(`${rag} ${id} ${viewport} ${err}`);
  }
  console.log('FACTS', JSON.stringify(facts));
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
