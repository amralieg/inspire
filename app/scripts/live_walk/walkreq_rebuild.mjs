// REQ-192 / REQ-197 / REQ-210: rebuild a published MVP "as is" from the Build page (Add or change features, Open all settings, tick "Rebuild as is", Build it Now).
// Usage: walkreq_rebuild.mjs <name> -- --session <id> --uc-id AI010UC001 --vp desktop|laptop
// Starts the rebuild only (REQ-1088: never waits on it); the check after it ends is walkreq_mvp.mjs on the same session (the App keeps its name, serves data, no __candidate view).
import { REBUILD_ENTRY } from './mvpChecks.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'req-rebuild', session: a.session });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const dlg = page.locator('[role=dialog]');
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.pageText = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 600); r.buttons = await page.getByRole('button').allInnerTexts().catch(() => []); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save();
}
await row('REQ-192-start', 'As-is rebuild of a published MVP starts from Add or change features', async () => {
  await page.goto(`${APP}/#/build/${a.session}/${a['uc-id']}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 90000 }).catch(() => {});
  await settle(page, 4000);
  // The list opens on the next best use case; select the built MVP's own row first.
  await page.getByRole('button', { name: new RegExp(a['uc-title'] || 'Detect Unusual Payment Amounts') }).first().click();
  await settle(page, 3000);
  // A published MVP has no "Change choices" (failed builds only): Add or change features, then Open all settings.
  await page.getByRole('button', { name: REBUILD_ENTRY.features }).first().click();
  await page.getByRole('button', { name: REBUILD_ENTRY.settings }).first().click({ timeout: 30000 });
  await dlg.waitFor({ state: 'visible', timeout: 30000 });
  const final = dlg.getByRole('button', { name: /All Good, Build it Now|Build it Now/ });
  const steps = [];
  for (let k = 0; k < 14 && !(await final.count()); k++) {
    steps.push((await dlg.innerText()).replace(/\n+/g, ' / ').slice(0, 120));
    const n = dlg.getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (!(await n.count())) break;
    await n.first().click(); await page.waitForTimeout(2500);
  }
  if (!(await final.count())) throw new Error('never reached Build it Now');
  const box = dlg.locator('[data-rebuild-as-is]').first();
  const boxSeen = await box.count();
  if (boxSeen) await box.check().catch(() => box.click());
  res.meta = { ...(res.meta || {}), steps: steps.length, rebuildAsIsBox: !!boxSeen };
  await final.first().click(); await page.waitForTimeout(6000);
  const text = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
  res.meta.afterStart = text.slice(0, 300);
  if (!boxSeen) return { rag: 'FAIL', cause: 'no "Rebuild as is" box on the last step (the wizard may have started a normal build)' };
});
res.save(); await browser.close();
