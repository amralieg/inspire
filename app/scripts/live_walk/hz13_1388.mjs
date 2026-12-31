// REQ-1388 re-walk: the ABOUT, CHANGE and VALUE panels open on #/start, then the 01 Start control must have an effect (not sit under an aside).
// Waits 6 s for the run list (walk616_noeffect settled too briefly: its ABOUT and CHANGE rows read NOT-FOUND, c98_hz13).
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'hz13_1388', viewport: VP });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const APPU = process.env.WALK_APP.replace(/\/$/, '');
const state = () => page.evaluate(() => ({ hash: location.hash, text: document.body.innerText.replace(/\s+/g, ' ').length, dialogs: document.querySelectorAll('[role=dialog],[role=alertdialog]').length, heads: [...document.querySelectorAll('h1,h2,h3')].map((h) => h.innerText).join('|').slice(0, 200), start: document.querySelector('button[aria-current=page]')?.innerText || '' }));
for (const [id, label] of [['ABOUT-01Start', 'About this value'], ['CHANGE-01Start', 'Change'], ['VALUE-01Start', 'Value across all runs']]) {
  const m = mark(log);
  await page.goto(`${APPU}/#/start`, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 6000);
  const n = await page.getByRole('button', { name: label, exact: true }).count();
  const ctl = page.getByRole('button', { name: label, exact: true }).filter({ visible: true }).first();
  const opened = n ? await ctl.click({ timeout: 8000 }).then(() => true).catch(() => false) : false; await settle(page, 2000);
  const s0 = await state(); await page.screenshot({ path: `${out}/shots/${VP}_${id}_open.png` });
  const nav = page.getByRole('button', { name: /01\s*Start/ }).filter({ visible: true }).first();
  const box = await nav.boundingBox().catch(() => null);
  const topHit = box ? await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.closest('button')?.innerText || e.tagName) : ''; }, [box.x + box.width / 2, box.y + box.height / 2]) : '';
  // Navigate away with the panel open through the router (#/run is an enabled page), then click 01 Start: it must bring #/start back.
  // Clicking 01 Start while already on #/start is a current-page marker (NOOP by design, Header setPage same page).
  await page.evaluate(() => { location.hash = '#/run'; }); await settle(page, 2500);
  const awayVia = (await state()).hash !== '#/start' ? 'hash #/run' : '';
  const sAway = await state();
  const clicked = box ? await nav.click({ timeout: 8000 }).then(() => true).catch(() => false) : false; await settle(page, 2000);
  const s1 = await state(); await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` });
  const changed = sAway.hash !== '#/start' && s1.hash === '#/start';
  res.rows.push({ id: `${VP}_${id}`, awayVia, matches: n, opened, navHit: topHit, clicked, s0, sAway, s1, changed, verdict: opened && clicked && /01\s*Start/.test(topHit) ? (changed ? 'EFFECT' : 'NOOP-CURRENT-PAGE-OR-DEFECT') : 'FAIL-UNREACHABLE', ...since(log, m) }); res.save();
}
await browser.close();
