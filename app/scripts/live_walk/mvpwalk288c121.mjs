// c121a1: REQ-288 re-walk on a built entity-matching MVP App (--uc <page id>, route /#/<uc>/work) after the records/compare fix.
// Rows: Unmerge from the row, Unmerge from the record drawer, batch undo from Recent changes. Differences from mvpwalk288c120:
// the drawer is closed by its Close button and checked gone before the next click (c120e3 clicked the list behind a drawer that had
// moved on to the next open record, so it showed an open record with no Unmerge); the drawer row is opened by the name of the merged
// record on the Merge tab and the drawer title is checked to name it; every count is re-read until it settles; the undo reply status,
// every records/compare status and the served asset hash are recorded.
import { createHash } from 'node:crypto';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'mvp288c121' });
const browser = await launch();
const tab = (page, name) => page.getByRole('tab', { name: new RegExp(`^${name}\\b`) }).first();
const counts0 = async (page) => Object.fromEntries((await page.getByRole('tab').allInnerTexts()).map((t) => { const [k, n] = t.split('\n'); return [k, Number(n)]; }));
const fresh = async (page) => { await page.goto(`${APP}/#/${a.uc}/work`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 6000); await page.locator('tbody tr').first().waitFor({ timeout: 60000 }).catch(() => {}); return counts0(page); };
const until = async (page, pred) => { let c = await fresh(page); for (let i = 0; i < 6 && !pred(c); i++) { await page.waitForTimeout(15000); c = await fresh(page); } return c; };
const drawer = (page) => page.locator('dialog.drawer[open]');
const closeDrawer = async (page) => {
  for (let i = 0; i < 3 && await drawer(page).count(); i++) { await drawer(page).getByRole('button', { name: 'Close', exact: true }).first().click().catch(() => {}); await settle(page, 1200); }
  return (await drawer(page).count()) === 0;
};
const records = (page) => page.locator('tbody tr').filter({ has: page.locator('button.cell-t') });
// Merge the first open record from its drawer's More menu; returns its name. The drawer is closed and checked gone after.
const mergeFirst = async (page, r) => {
  const first = records(page).first(); const name = (await first.locator('button.cell-t').innerText()).split('\n')[0].trim();
  await first.locator('button.cell-t').click(); await drawer(page).waitFor({ timeout: 20000 }); await settle(page, 2500);
  await drawer(page).locator('[data-act="more"]').first().click(); await settle(page, 800);
  r.mergeItems = await page.locator('[data-choice="merge"]').count();
  await page.locator('[data-choice="merge"]').first().click(); await settle(page, 5000);
  r.drawerClosedAfterMerge = await closeDrawer(page);
  return name;
};
const confirm = async (page, scope) => { await scope.locator('button.btn--pri').last().click(); await settle(page, 5000); };
for (const vp of ['desktop', 'laptop']) {
  const { page, log, context } = await openContext(browser, { viewport: vp, theme: 'light' });
  const compares = []; const undos = [];
  page.on('response', async (q) => {
    const u = new URL(q.url());
    if (u.pathname.endsWith('/api/records/compare')) compares.push(`${q.status()} ${u.searchParams.get('mode')} ${u.searchParams.get('measure') || ''}`);
    if (u.pathname.endsWith('/api/records/undo')) undos.push(`${q.status()} ${(await q.text().catch(() => '')).slice(0, 160)}`);
  });
  const row = (id, fn) => async () => {
    const m = mark(log); const c0n = compares.length; const u0 = undos.length;
    const r = { id: `${id}_${vp}`, viewport: vp, steps: [], writes: [] };
    const onReq = (q) => { if (q.method() !== 'GET') r.writes.push(`${q.method()} ${new URL(q.url()).pathname}`); }; page.on('request', onReq);
    try { await fn(r); } catch (e) { r.error = String(e.message).split('\n')[0]; r.pass = false; }
    page.off('request', onReq); r.shot = `shots/${id}_${vp}.png`; await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    r.compares = compares.slice(c0n); r.undos = undos.slice(u0); r.log = since(log, m);
    r.rag = r.pass && r.writes.length && !r.log.consoleErrors.length && !r.log.badResponses.length ? 'PASS' : 'FAIL'; res.rows.push(r); res.save();
  };
  await fresh(page);
  if (vp === 'desktop') {
    const served = await page.evaluate(async () => { const s = [...document.scripts].map((x) => x.src).find((x) => /assets\/app[^/]*\.js/.test(x)); const t = s ? await (await fetch(s)).text() : ''; return { src: s, text: t }; });
    res.served = { src: served.src, sha256: createHash('sha256').update(served.text).digest('hex').slice(0, 16), expected: a.hash || '' }; res.save();
  }
  await row('REQ288_row', async (r) => {
    const name = await mergeFirst(page, r); r.steps.push(`merged ${name} from its drawer More menu; drawer closed ${r.drawerClosedAfterMerge}`);
    const c0 = await until(page, (c) => c.Merge >= 1); r.c0 = c0;
    await tab(page, 'Merge').click(); await settle(page, 4000);
    const undo = page.locator('tbody [data-row-undo]').first(); r.unmergeButtons = await page.locator('tbody [data-row-undo]').count();
    r.unmergeWord = await undo.innerText();
    await undo.click(); await settle(page, 1500); r.steps.push(`Merge tab: clicked row ${r.unmergeWord}`);
    await confirm(page, page.locator('tbody .row-ask').first()); r.steps.push('confirmed in the row');
    const c1 = await until(page, (c) => c.Merge === c0.Merge - 1); r.c1 = c1; r.steps.push(`counts before ${JSON.stringify(c0)} after ${JSON.stringify(c1)}`);
    r.pass = c0.Merge >= 1 && c1.Merge === c0.Merge - 1 && c1.Open === c0.Open + 1 && r.unmergeWord === 'Unmerge';
  })();
  await row('REQ288_drawer', async (r) => {
    const before = await fresh(page);
    const name = await mergeFirst(page, r); r.steps.push(`merged ${name} from its drawer More menu; drawer closed ${r.drawerClosedAfterMerge}`);
    const c0 = await until(page, (c) => c.Merge === before.Merge + 1); r.c0 = c0;
    await tab(page, 'Merge').click(); await settle(page, 4000);
    const target = records(page).filter({ hasText: name }).first();
    r.mergedRowFound = await target.count();
    await target.locator('button.cell-t').click(); await drawer(page).waitFor({ timeout: 20000 });
    r.drawerTitle = (await drawer(page).getAttribute('aria-label')) || ''; r.steps.push(`Merge tab: opened the drawer of ${name} (title "${r.drawerTitle}")`);
    const btn = drawer(page).locator('[data-undo-close]').first(); await btn.waitFor({ timeout: 30000 });
    r.drawerWord = (await btn.innerText()).trim();
    await btn.click(); await settle(page, 1500);
    await confirm(page, drawer(page).locator('.undo-ask').first()); r.steps.push(`drawer: clicked ${r.drawerWord} and confirmed`);
    await closeDrawer(page);
    const c1 = await until(page, (c) => c.Merge === c0.Merge - 1 && c.Open === c0.Open + 1); r.c1 = c1; r.steps.push(`counts before ${JSON.stringify(c0)} after ${JSON.stringify(c1)}`);
    r.pass = c1.Merge === c0.Merge - 1 && c1.Open === c0.Open + 1 && r.drawerWord === 'Unmerge' && r.drawerTitle.includes(name) && r.writes.includes('POST /api/records/undo');
  })();
  await row('REQ288_batch', async (r) => {
    const b0 = await fresh(page); r.b0 = b0;
    const boxes = page.locator('tbody input[type=checkbox][aria-label^="Select "]');
    for (let i = 0; i < 2; i++) await boxes.nth(i).check();
    await page.locator('[data-bulk="done"]').first().click(); await settle(page, 800);
    await page.locator('.bulk-pop button[type=submit]').first().click(); r.steps.push('bulk Resolve of 2 rows confirmed'); await settle(page, 6000);
    const c0 = await until(page, (c) => c.Open <= b0.Open - 2); r.c0 = c0;
    await page.getByRole('button', { name: 'Recent changes' }).first().click(); await settle(page, 2500);
    const dlg = page.getByRole('dialog', { name: 'Recent changes' });
    r.items = await dlg.locator('[data-batch]').count();
    await dlg.getByRole('button', { name: /^Undo/ }).first().click(); r.steps.push(`Recent changes (${r.items} batches): clicked Undo on the newest`); await settle(page, 4000);
    await dlg.getByRole('button', { name: 'Done' }).click().catch(() => {});
    const c1 = await until(page, (c) => c.Open === c0.Open + 2); r.c1 = c1; r.steps.push(`counts before ${JSON.stringify(c0)} after ${JSON.stringify(c1)}`);
    r.pass = c1.Open === c0.Open + 2 && c1.Merge === c0.Merge;
  })();
  if (vp === 'laptop' && a.cleanup) {
    // Owned cleanup: Unmerge every record left on the Merge tab (the pair c120e3 left), so the MVP ends with no merged pair.
    const c = await fresh(page); res.cleanup = { before: c, steps: [] };
    for (let i = 0; i < 5; i++) {
      await tab(page, 'Merge').click(); await settle(page, 4000);
      const undo = page.locator('tbody [data-row-undo]').first(); if (!(await undo.count())) break;
      await undo.click(); await settle(page, 1500); await confirm(page, page.locator('tbody .row-ask').first()); res.cleanup.steps.push('row Unmerge');
      await fresh(page);
    }
    res.cleanup.after = await until(page, (x) => x.Merge === 0); res.save();
  }
  await context.close();
}
await browser.close(); res.save();
