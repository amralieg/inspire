// REQ-449 and REQ-472 walk (w449r1): the Value dialog (a) opened and closed with no edit sends no PUT to /api/inspire/value/answers,
// (b) after an edit, "Accept and save" saves (one PUT, the edit in its body, the value persists after a reload) and closes the dialog.
// Usage: --session ID --expect index-HASH.js. One screenshot per REQ and viewport: REQ-449_<vp>.png (no-PUT close), REQ-472_<vp>.png (saved and closed).
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';
const a = args();
const res = results(a.out, { walk: 'walk449' });
const browser = await launch();
const dlgText = async (page) => ((await page.locator('[role=dialog]').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 500);
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx; const m = mark(ctx.log);
  const r449 = { id: 'REQ-449', viewport, steps: [] }; const r472 = { id: 'REQ-472', viewport, steps: [] };
  const puts = []; let putAt = 0;
  page.on('request', (r) => { if (r.method() === 'PUT' && /value\/answers/.test(r.url())) puts.push({ t: Date.now(), url: r.url(), body: r.postData() || '' }); });
  try {
    const html = await (await ctx.context.request.get(APP + '/')).text();
    r449.servedAssets = r472.servedAssets = [...new Set(html.match(/assets\/index-[A-Za-z0-9_.-]+\.js/g) || [])];
    r449.hashMatch = r472.hashMatch = !!a.expect && r449.servedAssets.some((s) => s.includes(String(a.expect)));
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    r449.homeText = ((await page.locator('body').innerText()).replace(/\s+/g, ' ')).slice(0, 160);
    r449.wizardOpenOnHome = await page.locator('[role=dialog]').count();
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    // let the review page's own background value queue finish before counting the dialog's PUTs
    let prev = -1; for (let i = 0; i < 24 && puts.length !== prev; i++) { prev = puts.length; await page.waitForTimeout(5000); }
    r449.putsBeforeDialog = puts.length;
    const title = (await page.getByRole('checkbox', { name: UC_SELECT }).first().getAttribute('aria-label')).replace(/^Select /, '');
    r449.uc = r472.uc = title;
    const P = '[data-value-edit-panel]';
    const open = async () => {
      if (!(await page.locator('[data-value-edit]').count())) await page.getByText(title, { exact: true }).first().click();
      await page.locator('[data-value-edit]').first().click();
      await page.locator(P).first().waitFor({ timeout: 30000 });
      await page.waitForTimeout(6000);
    };
    // (a) REQ-449: open the Edit value dialog and close it twice (Keep this number, then Escape) with no edit: no PUT
    const n0 = puts.length;
    await open(); r449.dialogOpened = true; r449.dialogHead = await dlgText(page);
    await page.screenshot({ path: `${a.out}/shots/REQ-449_${viewport}_open.png` });
    await page.locator(P).getByRole('button', { name: /^Keep this number/ }).click(); await page.waitForTimeout(4000);
    r449.closedByKeep = (await page.locator(P).count()) === 0;
    await open(); await page.keyboard.press('Escape'); await page.waitForTimeout(8000);
    r449.closedByEscape = (await page.locator(P).count()) === 0;
    r449.dialogClosed = r449.closedByKeep && r449.closedByEscape;
    r449.putsOnOpenClose = puts.length - n0;
    await page.screenshot({ path: `${a.out}/shots/REQ-449_${viewport}.png` });
    // (b) REQ-472: Let me add manually, edit the number, Save: one PUT with the number, the dialog closes
    await open();
    const amount = String(viewport === 'desktop' ? 234567 : 345678);
    await page.locator(P).getByRole('button', { name: /^Let me add manually/ }).click();
    await page.locator(P).getByLabel(/^Number/).fill(amount);
    await page.locator(P).getByLabel(/^By whom/).fill('live walk');
    await page.locator(P).getByLabel(/^Reason/).fill('REQ-472 live walk edit');
    const edited = { after: amount }; r472.edited = edited;
    const save = page.locator(P).getByRole('button', { name: /^Save$/ });
    r472.saveEnabled = await save.isEnabled();
    const n1 = puts.length;
    await page.screenshot({ path: `${a.out}/shots/REQ-472_${viewport}_edited.png` });
    await save.click(); const t1 = Date.now();
    for (let i = 0; i < 30 && (await page.locator(P).count()); i++) await page.waitForTimeout(1000);
    r472.dialogClosedAfterSave = (await page.locator(P).count()) === 0;
    r472.closeMs = Date.now() - t1;
    await page.waitForTimeout(3000);
    r472.putsOnSave = puts.length - n1;
    r472.putBodyHasEdit = puts.slice(n1).some((p) => p.body.includes(amount));
    r472.errorAfterSave = r472.dialogClosedAfterSave ? '' : await dlgText(page);
    await page.screenshot({ path: `${a.out}/shots/REQ-472_${viewport}.png` });
    // persistence: reload, then read the saved answers back (same route, the session ids from the PUT body) and through the UI (Edit value shows the saved number)
    r472.puts = puts.slice(n1).map((p) => { let j = {}; try { j = JSON.parse(p.body); } catch {} return { uc: j.use_case_id, origin: j.answers?.origin ?? j.origin, manual: !!(j.answers?.manual ?? j.manual), len: p.body.length }; });
    await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 6000);
    const mine = puts.slice(n1).find((p) => p.body.includes(amount));
    if (mine) {
      const j = JSON.parse(mine.body);
      const q = new URLSearchParams({ inspire_database: j.inspire_database, warehouse_id: j.warehouse_id, session_id: String(j.session_id) }).toString();
      const g = await page.evaluate(async (u) => { const x = await fetch(u); return { s: x.status, b: await x.text() }; }, `/api/inspire/value/answers?${q}`);
      r472.reload = { status: g.s, hasEdit: g.b.includes(amount), len: g.b.length };
    }
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    await page.getByText(r472.uc, { exact: true }).first().click();
    await page.locator('[data-value-edit]').first().click();
    await page.locator(P).first().waitFor({ timeout: 30000 });
    r472.panelAfterReload = ((await page.locator('[data-panel-amount]').first().innerText()) || '').trim();
    r472.panelHead = await dlgText(page);
    await page.screenshot({ path: `${a.out}/shots/REQ-472_${viewport}_after_reload.png` });
    await page.keyboard.press('Escape');
  } catch (e) { r472.error = r449.error = String(e.message).split('\n')[0].slice(0, 300); r472.dialogNow = await dlgText(page); await page.screenshot({ path: `${a.out}/shots/fail_${viewport}.png` }).catch(() => {}); }
  Object.assign(r449, since(ctx.log, m)); r472.console = r449.consoleErrors?.length;
  r449.putsTotal = puts.length;
  res.rows.push(r449, r472); res.save();
  await ctx.context.close();
}
await browser.close();
