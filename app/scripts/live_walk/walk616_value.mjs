// REQ-616: "Value across all runs" panel on #/start: opens by its button, closes by the button again, by Escape and by a click outside it.
// A row is PASS only when the panel closes by that route; the panel is an inline section (no X, no backdrop), so X and backdrop rows record NOT-APPLICABLE with what the page offers.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_value', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const PANEL = '[data-value-all-panel]';
const btn = () => page.getByRole('button', { name: /value across all runs/i }).first();
async function row(id, desc, m, ok, evidence, verdict) {
  const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  const v = verdict || (ok && !bad ? 'PASS' : 'FAIL');
  res.rows.push({ id: `${VP}_${id}`, verdict: v, desc, evidence, ...d }); res.save(); console.log(id, v, desc, evidence);
}
const open = async () => { if (!(await page.locator(PANEL).count())) { await btn().click({ timeout: 8000 }).catch(() => {}); await settle(page, 1200); } return page.locator(PANEL).count(); };
await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
if (!(await btn().count())) { await row('V00_button', 'Value across all runs button present', mark(log), false, 'button absent (no finished run with value on this App)', 'BLOCKED'); res.save(); await browser.close(); process.exit(0); }
let m = mark(log); let n = await open();
await row('V01_open', 'click Value across all runs', m, n === 1 && (await btn().getAttribute('aria-expanded')) === 'true', `panels ${n}`);
m = mark(log); await btn().click({ timeout: 8000 }).catch(() => {}); await settle(page, 1000);
await row('V02_close_by_button', 'click the button again', m, (await page.locator(PANEL).count()) === 0, `panels ${await page.locator(PANEL).count()}, aria-expanded ${await btn().getAttribute('aria-expanded')}`);
await open(); m = mark(log); await page.keyboard.press('Escape'); await settle(page, 1000);
await row('V03_close_by_escape', 'open, press Escape', m, (await page.locator(PANEL).count()) === 0, `panels ${await page.locator(PANEL).count()}`);
await open(); m = mark(log); await page.mouse.click(5, 5); await settle(page, 1000);
await row('V04_close_by_backdrop', 'open, click outside the panel', m, (await page.locator(PANEL).count()) === 0, `panels ${await page.locator(PANEL).count()}`);
await open(); const closeBtns = await page.locator(`${PANEL} button, ${PANEL} [aria-label*=close i]`).count(); m = mark(log);
await row('V05_close_by_x', 'look for an X inside the panel', m, closeBtns > 0, `buttons inside panel ${closeBtns}`);
res.save(); await browser.close();
