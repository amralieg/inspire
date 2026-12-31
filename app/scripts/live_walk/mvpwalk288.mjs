// REQ-288 on a built entity-matching MVP App: Unmerge from the row, Unmerge from the record drawer, and batch undo from Recent changes.
// Merges 2 of the scratch MVP's own open records (row Merge button), then reverses them. Counts are read after a reload and BEFORE a dialog is opened
// (a reload closes the dialog; c104w04r8 clicked Undo after such a reload and timed out).
import { args, launch, openContext, settle, results, mark, since, ackMvpNotice } from './walklib.mjs';
import { appPage } from './mvp_build.mjs';
import { resolveFromApp } from './rowwalk.mjs';
const a = args();
await resolveFromApp(a, ['session', 'uc', 'uc-id', 'mvp-url']);
if (!a['mvp-url']) throw new Error('--mvp-url required');
const MVP = String(a['mvp-url']).replace(/#.*$/, '').replace(/\/$/, '');
const res = results(a.out, { walk: 'mvp288' });
const browser = await launch();
let work = '';
const tab = (page, name) => page.getByRole('tab', { name: new RegExp(`^${name}\\b`) }).first();
const counts0 = async (page) => Object.fromEntries((await page.getByRole('tab').allInnerTexts()).map((t) => { const [k, n] = t.split('\n'); return [k, Number(n)]; }));
const fresh = async (page) => { await page.goto(`${MVP}/#/${work}/work`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 6000); await ackMvpNotice(page); await page.locator('tbody tr').first().waitFor({ timeout: 60000 }).catch(() => {}); return counts0(page); };
// Tab counts lag a refresh behind a write: re-read until the predicate holds (up to ~100 s), returning the last read.
const until = async (page, pred) => { let c = await fresh(page); for (let i = 0; i < 5 && !pred(c); i++) { await page.waitForTimeout(15000); c = await fresh(page); } return c; };
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  work ||= await appPage(context, a.uc, MVP);
  const row = (id, fn) => async () => {
    const m = mark(log); const r = { id: `${id}_${vp}`, viewport: vp, steps: [] };
    try { await fn(r); } catch (e) { r.error = String(e.message).split('\n')[0]; r.pass = false; }
    r.shot = `shots/${id}_${vp}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    r.html = (await page.locator('body').innerText().catch(() => '')).slice(0, 600);
    r.log = since(log, m); r.rag = r.pass && !r.log.consoleErrors.length && !r.log.badResponses.length ? 'PASS' : 'FAIL'; res.rows.push(r); res.save();
  };
  const mergeFirst = async (r) => {
    // No row is suggested as Merge in this data, so the row has no Merge button: merge from the record panel's More menu (data-choice=merge).
    await page.locator('tbody tr').first().locator('td').nth(2).click(); await settle(page, 3000);
    await page.locator('[data-act="more"]').first().click(); await settle(page, 800);
    r.mergeItems = await page.locator('[data-choice="merge"]').count();
    await page.locator('[data-choice="merge"]').first().click(); await settle(page, 5000);
    await page.keyboard.press('Escape').catch(() => {});
  };
  const confirm = async (scope) => { await scope.locator('button.btn--pri').last().click(); await settle(page, 5000); };
  await fresh(page);
  // Row Unmerge: merge one row, find it on the Merge tab, Unmerge it from the row, expect Merge -1 and Open +1.
  await row('REQ288_row', async (r) => {
    await mergeFirst(r); r.steps.push(`clicked row Merge from the record panel More menu`);
    const c0 = await until(page, (c) => c.Merge >= 1); r.c0 = c0;
    await tab(page, 'Merge').click(); await settle(page, 4000);
    const undo = page.locator('tbody [data-row-undo]').first(); r.unmergeButtons = await page.locator('tbody [data-row-undo]').count();
    r.unmergeWord = await undo.innerText();
    await undo.click(); await settle(page, 1500); r.steps.push(`Merge tab: clicked row ${r.unmergeWord}`);
    await confirm(page.locator('tbody .row-ask').first()); r.steps.push('confirmed in the row');
    const c1 = await until(page, (c) => c.Merge === c0.Merge - 1); r.c1 = c1; r.steps.push(`counts before ${JSON.stringify(c0)} after ${JSON.stringify(c1)}`);
    r.pass = c0.Merge >= 1 && c1.Merge === c0.Merge - 1 && c1.Open === c0.Open + 1 && r.unmergeWord === 'Unmerge';
  })();
  // Drawer Unmerge: merge one row, open its record panel from the Merge tab, Unmerge there.
  await row('REQ288_drawer', async (r) => {
    await mergeFirst(r); r.steps.push('clicked row Merge');
    const c0 = await fresh(page); r.c0 = c0;
    await tab(page, 'Merge').click(); await settle(page, 4000);
    await page.locator('tbody tr').first().locator('td').nth(2).click(); await settle(page, 3000); r.steps.push('opened the record panel from the Merge tab');
    const btn = page.locator('[data-undo-close]').first(); r.drawerButtons = await page.locator('[data-undo-close]').count();
    r.drawerWord = await btn.innerText();
    r.undoReplies = []; page.on('response', async (x) => { if (x.url().endsWith('/records/undo')) r.undoReplies.push({ status: x.status(), body: (await x.text().catch(() => '')).slice(0, 300) }); });
    r.countReplies = []; page.on('response', async (x) => { if (x.url().endsWith('/records') && x.request().method() === 'POST') { const j = await x.json().catch(() => null); if (j?.status_counts) r.countReplies.push(j.status_counts); } });
    await btn.click(); await settle(page, 1500);
    await confirm(page.locator('.undo-ask').first()); r.steps.push(`panel: clicked ${r.drawerWord} and confirmed`);
    const c1 = await until(page, (c) => c.Merge === c0.Merge - 1); r.c1 = c1; r.steps.push(`counts before ${JSON.stringify(c0)} after ${JSON.stringify(c1)}`);
    r.pass = c1.Merge === c0.Merge - 1 && c1.Open === c0.Open + 1 && r.drawerWord === 'Unmerge';
  })();
  // Batch undo: bulk Resolve 2 rows (status only), read counts, open Recent changes, Undo the newest batch, read counts after a reload.
  await row('REQ288_batch', async (r) => {
    const boxes = page.locator('tbody input[type=checkbox][aria-label^="Select "]');
    for (let i = 0; i < 2; i++) await boxes.nth(i).check();
    await page.locator('[data-bulk="done"]').first().click(); await settle(page, 800);
    await page.locator('.bulk-pop button[type=submit]').first().click(); r.steps.push('bulk Resolve of 2 rows confirmed'); await settle(page, 6000);
    const c0 = await until(page, (c) => c.Open <= 343); r.c0 = c0;
    await page.getByRole('button', { name: 'Recent changes' }).first().click(); await settle(page, 2500);
    const dlg = page.getByRole('dialog', { name: 'Recent changes' });
    r.items = await dlg.locator('[data-batch]').count(); r.top = (await dlg.innerText()).slice(0, 300);
    await dlg.getByRole('button', { name: /^Undo/ }).first().click(); r.steps.push(`Recent changes (${r.items} batches): clicked Undo on the newest`); await settle(page, 4000);
    r.after = (await dlg.innerText().catch(() => '')).slice(0, 300);
    await dlg.getByRole('button', { name: 'Done' }).click().catch(() => {});
    const c1 = await until(page, (c) => c.Open === c0.Open + 2); r.c1 = c1; r.steps.push(`counts before ${JSON.stringify(c0)} after ${JSON.stringify(c1)}`);
    r.pass = c1.Open === c0.Open + 2 && c1.Merge === c0.Merge;
  })();
  await context.close();
}
await browser.close(); res.save();
