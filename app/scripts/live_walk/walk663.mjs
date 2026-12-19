// REQ-663 live walk: the Generate docs Style step shows a readable 4:3 page crop per style (>=96px wide, natural size not upscaled), full width, no console errors. Usage: --session <run id> (optional). Rows REQ-663_<viewport>.
import * as lib from './walklib.mjs';
const fail = (f, cond, why) => { if (!cond) f.push(why); return !!cond; };
async function openReview(page, a) {
  if (a.session) { await page.goto(`${lib.APP}/#/review/${encodeURIComponent(a.session)}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); }
  else {
    await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await lib.settle(page, 3000);
    const rows = page.locator('[data-run-row]');
    await rows.first().waitFor({ timeout: 45000 }).catch(() => {});
    const n = await rows.count();
    let opened = false;
    for (let i = 0; i < n && !opened; i++) {
      const txt = (await rows.nth(i).innerText()).toLowerCase();
      if (/running|queued|planned|deferred|failed/.test(txt)) continue;
      await rows.nth(i).click();
      // a Runs row opens a side drawer; its footer Open button (last Open on the page) goes to the review
      await page.getByRole('button', { name: 'Open', exact: true }).last().click();
      // a run the launch ledger cannot place is refused by design (SEC-02, 403 on /api/run/<id>): try the next finished run
      if (await page.locator('[data-use-case-row]').first().waitFor({ timeout: 25000 }).then(() => true, () => false)) { opened = true; break; }
      await page.goto(`${lib.APP}/#/runs`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await rows.first().waitFor({ timeout: 45000 }).catch(() => {});
    }
    if (!opened) throw new Error(`no finished run on the Runs page opens a review (${n} rows)`);
  }
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
  await lib.settle(page, 2000);
}

async function row663(page) {
  const f = [];
  const boxes = page.locator('[data-use-case-row] input[type=checkbox], [data-use-case-row] [role=checkbox]');
  if (!(await boxes.count())) { f.push('no use case checkbox to select'); return f; }
  await boxes.first().check({ force: true }).catch(async () => { await boxes.first().click({ force: true }); });
  await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
  const dialog = page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor({ timeout: 20000 });
  const cur = (d) => d.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
  // the scope choice exists only when several use cases are selected; with one selected there is nothing to pick
  if (await dialog.locator('[data-doc-scope="each"]').count()) await dialog.locator('[data-doc-scope="each"]').click();
  for (let i = 0; i < 9 && (await cur(dialog)) !== 'style'; i++) { await dialog.getByRole('button', { name: /^Next/ }).click(); await page.waitForTimeout(500); }
  if (!fail(f, (await cur(dialog)) === 'style', 'the Style step was not reached')) return f;
  const thumbs = dialog.locator('[data-doc-style-thumb]');
  await thumbs.first().waitFor({ timeout: 30000 }).catch(() => {});
  const shapes = await thumbs.evaluateAll((els) => Promise.all(els.map(async (img) => {
    await img.decode().catch(() => {});
    const r = img.getBoundingClientRect();
    return { natural: img.naturalWidth / Math.max(1, img.naturalHeight), nw: img.naturalWidth, w: r.width, shown: !!img.offsetParent };
  })));
  fail(f, shapes.length >= 4, `only ${shapes.length} style thumbnails`);
  shapes.forEach((t, i) => {
    fail(f, t.shown && t.nw > 0, `thumb ${i} did not load or is hidden`);
    fail(f, t.natural > 1.2 && t.natural < 1.45, `thumb ${i} is not a 4:3 crop (${t.natural.toFixed(3)})`);
    fail(f, t.w >= 96, `thumb ${i} is ${Math.round(t.w)}px wide, under 96`);
  });
  f.thumbs = shapes.length;
  return f;
}

const a = lib.args();
const out = a.out || '.';
const res = lib.results(out, { walk: 'REQ-663', title: 'Style step previews' });
const browser = await lib.launch();
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const row = { id: `REQ-663_${viewport}`, viewport, title: 'REQ-663' };
  let m = lib.mark(log);
  try { await openReview(page, a); m = lib.mark(log); const f = await row663(page); row.failures = [...f]; row.thumbs = f.thumbs; }
  catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
  row.shot = `shots/REQ-663_${viewport}.png`;
  await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
  Object.assign(row, lib.since(log, m));
  row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${row.id} failures=${row.failures.join(' | ')} console=${row.consoleErrors.length} page=${row.pageErrors.length} bad=${row.badResponses.join(',')} thumbs=${row.thumbs}`);
  res.rows.push(row);
  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
