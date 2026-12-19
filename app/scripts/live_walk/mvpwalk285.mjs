// REQ-285 / REQ-288 on a built entity-matching MVP App: bulk "Resolve" changes status only (merge count unchanged);
// Unmerge works from the row; Recent changes lists and undoes a batch. Writes only the scratch MVP's own records.
import { workRoute } from './mvpRoute.mjs';
import { openScreen } from './openScreen.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'mvp285-288' });
const browser = await launch();
const tab = (page, name) => page.getByRole('tab', { name: new RegExp(`^${name}\\b`) }).first();
const counts = async (page) => { await page.waitForTimeout(15000); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 6000); await openScreen(page); await page.locator('tbody tr').first().waitFor({ timeout: 60000 }).catch(() => {}); return counts0(page); };
const counts0 = async (page) => Object.fromEntries((await page.getByRole('tab').allInnerTexts()).map((t) => { const [k, n] = t.split('\n'); return [k, Number(n)]; }));
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const row = (id, fn) => async () => {
    const m = mark(log); const r = { id: `${id}_${vp}`, viewport: vp, steps: [] };
    try { await fn(r); } catch (e) { r.error = String(e.message).split('\n')[0]; r.pass = false; }
    r.shot = `shots/${id}_${vp}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    r.log = since(log, m); r.rag = r.pass && !r.log.consoleErrors.length && !r.log.badResponses.length ? 'PASS' : 'FAIL'; res.rows.push(r); res.save();
  };
  await page.goto(`${APP}${workRoute(a)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000); await openScreen(page);
  await page.locator('tbody tr').first().waitFor({ timeout: 90000 });
  await row('REQ285', async (r) => {
    const c0 = await counts(page); r.c0 = c0;
    const boxes = page.locator('tbody input[type=checkbox][aria-label^="Select "]');
    for (let i = 0; i < 2; i++) await boxes.nth(i).check();
    await page.locator('[data-bulk="done"]').first().click(); await settle(page, 800);
    await page.screenshot({ path: `${a.out}/shots/REQ285_${vp}_popover.png` }).catch(() => {});
    await page.locator('.bulk-pop button[type=submit]').first().click(); r.steps.push('selected 2 rows, clicked bulk Resolve then confirm');
    await settle(page, 6000);
    const c1 = await counts(page); r.c1 = c1;
    r.steps.push(`tab counts before ${JSON.stringify(c0)} after ${JSON.stringify(c1)}`);
    r.pass = c1.Merge === c0.Merge && c1.Open === c0.Open - 2;
  })();
  await row('REQ288_batch', async (r) => {
    await page.getByRole('button', { name: 'Recent changes' }).first().click(); await settle(page, 2500);
    const dlg = page.getByRole('dialog', { name: 'Recent changes' });
    r.items = await dlg.locator('[data-batch]').count(); r.text = (await dlg.innerText()).slice(0, 500); r.steps.push(`Recent changes lists ${r.items} batches`);
    const c0 = await counts(page);
    await dlg.getByRole('button', { name: /^Undo/ }).first().click(); r.steps.push('clicked Undo on the newest batch'); await settle(page, 4000);
    r.undoText = (await dlg.innerText()).slice(0, 400);
    await dlg.getByRole('button', { name: 'Done' }).click(); await settle(page, 3000);
    const c1 = await counts(page); r.steps.push(`tab counts before ${JSON.stringify(c0)} after ${JSON.stringify(c1)}`);
    r.pass = r.items > 0 && c1.Open === c0.Open + 2;
  })();
  await row('REQ288_row', async (r) => {
    r.suggested = await page.locator('tbody').first().innerText().then((t) => ({ merge: (t.match(/\bMerge\b/g) || []).length, monitor: (t.match(/\bMonitor\b/g) || []).length }));
    r.unmergeButtons = await page.getByRole('button', { name: /^Unmerge/ }).count();
    r.steps.push(`first page: suggested actions ${JSON.stringify(r.suggested)}, Unmerge buttons ${r.unmergeButtons}`);
    r.pass = false; r.blocked = r.unmergeButtons === 0;
  })();
  await context.close();
}
await browser.close(); res.save();
