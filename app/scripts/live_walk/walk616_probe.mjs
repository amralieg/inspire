// REQ-616 R01/R02 (fix616e): dump the visible interactive controls of a page state, so a control the per-click walk could not find is located by what is on screen.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'walk616_probe', viewport: VP });
const browser = await launch(); const { page } = await openContext(browser, { viewport: VP, theme: 'light' });
const dump = () => page.evaluate(() => [...document.querySelectorAll('button, a[href], [role=tab], [role=button], summary, input, select, textarea, [role=radio], [role=option], [role=menuitem], [aria-expanded]')]
  .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; })
  .map((e) => `${e.tagName.toLowerCase()}${e.getAttribute('role') ? '[' + e.getAttribute('role') + ']' : ''}:${(e.getAttribute('aria-label') || e.innerText || e.placeholder || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 40)}${e.disabled ? ' (disabled)' : ''}${e.getAttribute('aria-expanded') ? ' exp=' + e.getAttribute('aria-expanded') : ''}`));
const STEPS = [['start', '#/start', []], ['start-about', '#/start', ['About this value']], ['start-change', '#/start', ['Change']], ['start-value', '#/start', ['Value across all runs']],
  ['runs', '#/runs', []], ['run', '#/run', []], ['monitor', '#/monitor', []]];
for (const [id, route, path] of STEPS) {
  await page.goto(`${APP}/${route}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  for (const p of path) { const b = page.getByRole('button', { name: p, exact: true }).filter({ visible: true }).first(); const n = await b.count(); if (!n) { res.rows.push({ id: `${VP}_${id}`, note: `opener ${p} not found as a button` }); break; } await b.click().catch((e) => res.rows.push({ id: `${VP}_${id}`, note: 'opener click: ' + String(e.message).split('\n')[0] })); await settle(page, 1500); }
  await page.screenshot({ path: `${out}/shots/${VP}_${id}.png` }).catch(() => {});
  res.rows.push({ id: `${VP}_${id}`, hash: await page.evaluate(() => location.hash), controls: await dump(), dialogs: await page.locator('[role=dialog],[aria-modal=true]').count(), text: (await page.innerText('body')).replace(/\s+/g, ' ').slice(0, 500) }); res.save();
}
res.save(); await browser.close();
