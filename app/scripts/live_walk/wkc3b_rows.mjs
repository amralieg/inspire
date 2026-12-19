// wkc3b: REQ-285 (a status-only bulk "done" never merges) and REQ-288 (Unmerge from the row, from the drawer, and a bulk batch undone from Recent changes)
// on the built entity-matching MVP App. Usage (through submit_walk.py --app <MVP App URL>): wkc3b_rows.mjs name -- [--vps desktop,laptop]
// Each flow ends with the rows open again so the second viewport starts from the same state. A missing control is a FAIL with the step named.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'wkc3b-rows', session: '1797574006' + '678134571' });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const rows = (page) => page.locator('tr:has(button:has-text("Keep separate")), [role=row]:has(button:has-text("Keep separate"))');
async function saved(page) { await page.waitForTimeout(1500); for (let i = 0; i < 40 && (await page.getByText(/Saving/).count()); i++) await page.waitForTimeout(1500); await page.waitForTimeout(2500); }
async function state(page) {
  const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  return { unmerge: await page.locator('[data-unmerge]').count(), undoClose: await page.locator('[data-undo-close]').count(),
    chips: ((/Open\s*(\d+)\s*Merge\s*(\d+)/.exec(t) || []).slice(1, 3).join('/')), open: Number((/Open\s*(\d+)/.exec(t) || [])[1] ?? -1), merge: Number((/Merge\s*(\d+)\s*Needs/.exec(t) || [])[1] ?? -1), acceptBtns: await page.locator('button:text-is("Accept")').count(), scope: (/Scope: [^.]*\./.exec(t) || [''])[0],
    unmergeText: (t.match(/Unmerge/g) || []).length, closed: (t.match(/\b(Done|Merged)\b/g) || []).length };
}
async function openList(page) {
  await page.goto(`${APP}/#/${process.env.WALK_UC || 'ai007uc001'}/work`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(7000);
  await page.locator('button:text-is("All records")').first().click(); await page.waitForTimeout(3000);
  await page.locator('button:text-is("Accept")').first().waitFor({ state: 'visible', timeout: 30000 });
}
for (const viewport of (a.vps || 'desktop,laptop').split(',')) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const flow = async (id, title, fn) => {
    const m = mark(log); const r = { id: `${id}_${viewport}`, req: id, title, viewport, steps: [] }; r.step = (s) => { r.steps.push(s); note(`${r.id}: ${s}`); };
    try { await fn(r); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    r.shot = `shots/${id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}`, fullPage: true }).catch(() => {});
    Object.assign(r, since(log, m));
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.error || r.failures?.length || dirty ? 'FAIL' : 'PASS'; res.rows.push(r); res.save(); note(`${r.rag} ${r.id} ${r.error || (r.failures || []).join('; ')}`);
  };
  // REQ-285: assign the 3 open pairs to me, then "Clear my queue" (mark my open done). No row may read Unmerge afterwards; the batch is undone from Recent changes.
  await flow('REQ-285', 'Mark my open done changes status only, never merges', async (r) => {
    r.failures = []; await openList(page); const s0 = await state(page); r.before = s0; r.step('opened All records');
    if (s0.unmerge) r.failures.push(`before: ${s0.unmerge} Unmerge controls already`);
    await page.locator('button:has-text("Assign them to me")').first().click(); await saved(page); r.step('clicked Assign them to me');
    const mine = page.locator('[role=tab]:has-text("Mine"), button:has-text("Mine")').first(); if (await mine.count()) { await mine.click().catch(() => {}); await page.waitForTimeout(2500); r.step('clicked Mine'); }
    const clr = page.locator('[data-clear-queue]').first(); await clr.waitFor({ state: 'visible', timeout: 20000 }); await clr.click(); r.step('clicked Clear my queue');
    r.popup = (await page.locator('[data-clear-confirm]').first().locator('xpath=ancestor::*[contains(@class,"bulk-pop")]').innerText().catch(() => '')).replace(/\s+/g, ' ');
    await page.locator('[data-clear-confirm]').first().click(); await saved(page); r.step('confirmed');
    await page.locator('button:text-is("All records")').first().click().catch(() => {}); await page.waitForTimeout(2500);
    const s1 = await state(page); r.after = s1;
    if (s1.unmerge) r.failures.push(`after Mark done: ${s1.unmerge} rows offer Unmerge (a merge happened)`);
    if (s1.unmergeText) r.failures.push(`after Mark done the page reads Unmerge ${s1.unmergeText} times`);
    if (s1.merge !== 0) r.failures.push(`Merge chip reads ${s1.merge}, expected 0`); if (!(s1.open < s0.open)) r.failures.push(`Open chip ${s0.open} -> ${s1.open}: nothing closed`);
    await openList(page).catch(() => {}); const s1b = await state(page); r.reloaded = s1b; if (s1b.merge !== 0) r.failures.push(`after reload Merge chip ${s1b.merge}`); r.step(`after: open ${s0.open}->${s1.open}, merge ${s1.merge}, reloaded ${s1b.chips}`);
  });
  // REQ-288 batch: Recent changes lists that bulk batch and Undo reopens the rows.
  await flow('REQ-288-batch', 'Recent changes undoes the bulk batch', async (r) => {
    r.failures = [];
    await page.locator('button:has-text("Recent changes")').first().click(); const dlg = page.getByRole('dialog', { name: 'Recent changes' }); await dlg.waitFor({ state: 'visible', timeout: 15000 });
    r.dialog = (await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 400); r.step('opened Recent changes');
    const undo = dlg.getByRole('button', { name: /Undo|Unmerge|Reopen/ }).first(); if (!(await undo.count())) throw new Error('no Undo button in Recent changes');
    await undo.click(); await saved(page); r.step('clicked Undo'); r.afterUndo = (await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    await page.keyboard.press('Escape'); await page.waitForTimeout(1500); await openList(page);
    const s = await state(page); r.after = s; if (s.acceptBtns < 3) r.failures.push(`rows not reopened: ${s.acceptBtns} Accept buttons`);
  });
  // REQ-288 row: merge the first pair (Accept), the row offers Unmerge, Unmerge restores it.
  await flow('REQ-288-row', 'Row Unmerge reverses a merge', async (r) => {
    r.failures = []; await openList(page); const s0 = await state(page);
    await page.locator('button:text-is("Accept")').first().click(); await saved(page); r.step('clicked Accept on row 1');
    const ask = page.getByRole('button', { name: /^(Merge|Accept|Confirm)\b/ }); r.afterAccept = await state(page);
    if (!r.afterAccept.unmerge) { const c = page.locator('[data-choice-confirm], [aria-label^="Confirm"] button').first(); if (await c.count()) { await c.click(); await saved(page); r.step('confirmed the merge'); r.afterAccept = await state(page); } }
    if (!r.afterAccept.unmerge) throw new Error(`no row Unmerge control after the merge (${JSON.stringify(r.afterAccept)})`);
    await page.locator('[data-unmerge]').first().click(); await page.waitForTimeout(1500); r.step('clicked row Unmerge');
    await page.getByRole('group', { name: 'Undo this decision' }).getByRole('button', { name: /^Unmerge$/ }).first().click(); await saved(page); r.step('confirmed Unmerge');
    const s2 = await state(page); r.after = s2; if (s2.unmerge) r.failures.push('row still offers Unmerge after Unmerge'); if (s2.acceptBtns < s0.acceptBtns) r.failures.push(`row not restored: Accept ${s0.acceptBtns} -> ${s2.acceptBtns}`);
  });
  // REQ-288 drawer: merge again, open the record, Unmerge from the drawer.
  await flow('REQ-288-drawer', 'Drawer Unmerge reverses a merge', async (r) => {
    r.failures = []; await openList(page); const s0 = await state(page);
    await page.locator('button:text-is("Accept")').first().click(); await saved(page);
    let st = await state(page); if (!st.unmerge) throw new Error('merge did not take (no row Unmerge)');
    await page.getByText(/^Franchise 0$/).first().click(); await page.waitForTimeout(3000); r.step('opened the record drawer');
    const u = page.locator('[data-undo-close]').first(); await u.waitFor({ state: 'visible', timeout: 15000 }); r.drawerBtn = (await u.innerText()).trim(); await u.click(); r.step('clicked drawer undo');
    await page.getByRole('group', { name: 'Undo this change' }).getByRole('button').first().click(); await saved(page); r.step('confirmed drawer Unmerge');
    await page.keyboard.press('Escape'); await page.waitForTimeout(1500); await openList(page);
    const s2 = await state(page); r.after = s2; if (s2.unmerge) r.failures.push('row still merged after drawer Unmerge'); if (s2.acceptBtns < s0.acceptBtns) r.failures.push(`not restored: Accept ${s0.acceptBtns} -> ${s2.acceptBtns}`);
  });
}
res.save(); await browser.close();
