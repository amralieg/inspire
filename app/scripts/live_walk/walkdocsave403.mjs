// DOCSAVE-B (C86-DOCSAVE-FOLDER, REQ-620): the App SP cannot write the run's business folder; Generate must end in a clear permission message, never blank or 500, and the made file stays.
// Usage: --session <id> (no --grant-folder). Rows per viewport (desktop 1440x900, laptop 1280x800): B01 generate one PDF into the refused folder.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';
const a = args(); const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'docsave403', session }); const meta = {};
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const dlg = (p) => p.locator('[role=dialog]');
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' }); const { page, log } = ctx;
  const bodies = [];
  const host = new URL(APP).host;
  page.on('response', async (r) => { const u = new URL(r.url()); if (u.host === host && r.status() >= 400) bodies.push({ status: r.status(), method: r.request().method(), path: u.pathname, body: (await r.text().catch(() => '')).slice(0, 400) }); });
  const m = mark(log); const r = { id: 'DOCSAVE-B', title: 'save into a folder the App cannot write', viewport, theme: 'light', clicks: [] }; const t0 = Date.now();
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ state: 'visible', timeout: 60000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); r.clicks.push('tab Overview'); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click(); r.clicks.push('Documents panel'); await settle(page, 3000);
    await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click(); r.clicks.push('overall Generate');
    await dlg(page).first().waitFor({ state: 'visible', timeout: 20000 });
    for (const k of ['infographic', 'pptx', 'pdf', 'xlsx', 'docx']) {
      const b = page.locator(`[data-doc-kind=${k}]`); if (!(await b.count())) continue;
      const on = (await b.getAttribute('aria-checked')) === 'true';
      if (on !== (k === 'pdf')) { await b.click(); r.clicks.push(`kind ${k}`); }
    }
    let fin = null;
    for (let k = 0; k < 14 && !fin; k++) {
      const f = dlg(page).getByRole('button', { name: /Generate \d+ files?/ });
      if (await f.count()) fin = f.first(); else { await dlg(page).getByRole('button', { name: /^Next/ }).first().click(); await page.waitForTimeout(1500); }
    }
    if (!fin) throw new Error('never reached the final Generate button');
    r.before = (await dlg(page).innerText()).slice(0, 600);
    await fin.click(); r.clicks.push('Generate 1 file');
    let states = [];
    for (let k = 0; k < 36; k++) { // 3 min
      await page.waitForTimeout(5000);
      states = await page.locator('[data-doc-file-state]').evaluateAll((l) => l.map((x) => `${x.dataset.docFile}=${x.dataset.docFileState}`));
      if (states.length && states.every((s) => /=(done|failed|stopped)$/.test(s))) break;
    }
    await settle(page, 1500);
    r.states = states; r.dialogText = (await dlg(page).innerText().catch(() => '')).slice(0, 1200);
    r.bodyLen = (await page.locator('body').innerText()).length;
    r.downloadOffered = await dlg(page).getByRole('button', { name: /Download/ }).count();
    r.saveResponses = bodies.filter((b) => b.path.endsWith('/docs/save'));
    const failed = states.some((s) => s.endsWith('=failed'));
    const msg = /permission|not allowed|no access|cannot write|denied|CAN MANAGE|folder/i.test(r.dialogText);
    const has500 = bodies.some((b) => b.status >= 500) || /Internal Server Error|undefined|\[object Object\]/.test(r.dialogText);
    const is403 = r.saveResponses.some((b) => b.status === 403);
    r.checks = { failed, msg, no500: !has500, is403, notBlank: r.dialogText.length > 40, textKept: r.dialogText.includes(r.before.split('\n')[0]) };
    r.rag = failed && msg && !has500 && is403 && r.checks.notBlank ? 'PASS' : 'FAIL';
    if (r.rag === 'FAIL') r.error = 'checks ' + JSON.stringify(r.checks);
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); r.rag = 'FAIL'; }
  r.shot = `shots/DOCSAVE-B_${viewport}_light.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m)); r.seconds = Math.round((Date.now() - t0) / 1000);
  r.otherBad = bodies.filter((b) => !b.path.endsWith('/docs/save')); // expected 403 on docs/save only
  if (r.otherBad.length || r.pageErrors.length) { r.rag = 'FAIL'; r.error = (r.error || '') + ' unexpected errors'; }
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${r.id} ${viewport} ${r.error || ''}`);
  await ctx.context.close();
}
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
