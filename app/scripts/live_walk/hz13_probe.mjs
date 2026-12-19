// hz13: list the visible controls on #/start after clicking Change and after opening Value across all runs (REQ-1388 NOT-FOUND triage).
import { args, launch, openContext, settle, results } from './walklib.mjs';
const a = args(); const out = a.out; const VP = a.viewport || 'desktop';
const res = results(out, { walk: 'hz13_probe', viewport: VP });
const browser = await launch(); const { page } = await openContext(browser, { viewport: VP, theme: 'light' });
const APPU = process.env.WALK_APP.replace(/\/$/, '');
const list = () => page.evaluate(() => [...document.querySelectorAll('button, a[href], [role=tab], [role=button], summary')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; }).map((e) => (e.getAttribute('aria-label') || e.innerText || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 40)));
for (const first of ['Change', 'Value across all runs']) {
  await page.goto(`${APPU}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  const el = page.getByText(first, { exact: true }).first(); const n = await page.getByText(first, { exact: true }).count();
  await el.click({ timeout: 8000 }).catch((e) => console.log('click fail', first, String(e).slice(0, 120))); await settle(page, 2000);
  await page.screenshot({ path: `${out}/shots/probe_${VP}_${first.replace(/\W/g, '')}.png` });
  res.rows.push({ id: `PROBE_${first}`, matches: n, hash: await page.evaluate(() => location.hash), controls: await list() }); res.save();
}
await browser.close();
