// REQ-616 C98-616-CLOSE: the "Value across all runs" panel closes by the toggle, an X, Escape and a click outside; a click inside keeps it open.
// Before every close row the panel is reopened and aria-expanded=true is asserted (a row that starts closed is a harness error, not a pass).
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616m', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const toggle = () => page.getByRole('button', { name: 'Value across all runs', exact: true });
const panel = () => page.locator('[data-value-all-panel]');
const expanded = () => toggle().getAttribute('aria-expanded');
const openPanel = async () => {
  await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  await toggle().click({ timeout: 15000 }); await panel().waitFor({ timeout: 15000 }); await settle(page, 500);
  if ((await expanded()) !== 'true') throw new Error('harness: panel not open (aria-expanded != true) at row start');
};
const closeBy = {
  'close-toggle': { how: 'clicked the toggle again', act: () => toggle().click() },
  'close-x': { how: 'clicked the X button inside the panel', act: () => panel().getByRole('button', { name: /close/i }).click() },
  'close-escape': { how: 'pressed Escape', act: () => page.keyboard.press('Escape') },
  'close-outside': { how: 'clicked at (5,5) outside the panel', act: () => page.mouse.click(5, 5) },
};
for (const [id, { how, act }] of Object.entries(closeBy)) {
  const m = mark(log); let verdict = 'PASS'; let note = how;
  try {
    await openPanel();
    await act(); await settle(page, 800);
    const gone = (await panel().count()) === 0; const ex = await expanded();
    const focusOk = id === 'close-escape' || id === 'close-x' ? await page.evaluate(() => document.activeElement?.textContent === 'Value across all runs') : true;
    if (!gone || ex !== 'false' || !focusOk) { verdict = 'FAIL'; note += `; panelGone=${gone} aria-expanded=${ex} focusOnToggle=${focusOk}`; }
  } catch (e) { verdict = 'FAIL'; note += `; ${String(e.message).slice(0, 160)}`; }
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  const d = since(log, m); if (d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length) verdict = 'FAIL';
  res.rows.push({ id: `${VP}_${id}`, verdict, note, ...d }); res.save(); console.log(id, verdict, note);
}
{ // must-keep: a click inside the panel leaves it open
  const m = mark(log); let verdict = 'PASS'; let note = 'clicked the panel heading';
  try { await openPanel(); await panel().locator('h2').click(); await settle(page, 800); if ((await panel().count()) !== 1 || (await expanded()) !== 'true') { verdict = 'FAIL'; note += '; panel closed'; } } catch (e) { verdict = 'FAIL'; note += `; ${String(e.message).slice(0, 160)}`; }
  await page.screenshot({ path: `${out}/shots/${VP}_keep-inside.png` }).catch(() => {});
  const d = since(log, m); res.rows.push({ id: `${VP}_keep-inside`, verdict, note, ...d }); res.save(); console.log('keep-inside', verdict, note);
}
res.save(); await browser.close();
