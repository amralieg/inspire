// Probe of a built MVP App (REQ-099): lists every page hash and the buttons on each, so the Save walk knows where the Save buttons are.
// Usage: --vp desktop|laptop. WALK_APP is the MVP App URL. Read-only: it clicks nothing.
import { args, launch, openContext, settle, results } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'probe099' });
const browser = await launch();
const { page, log, viewport } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const APP = (process.env.WALK_APP || '').replace(/\/$/, '');
await page.goto(`${APP}/#/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
const links = [...new Set(await page.locator('a[href^="#/"]').evaluateAll((as) => as.map((x) => x.getAttribute('href'))))];
console.log('LINKS', JSON.stringify(links));
for (const h of ['#/', ...links].slice(0, 40)) {
  await page.goto(`${APP}/${h}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
  const buttons = await page.locator('button:visible').evaluateAll((bs) => bs.map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 40)).filter(Boolean));
  const marks = await page.locator('[data-money-save],[data-override-save],[data-reason-save],[data-override-open],[data-move]').count();
  const row = { id: `P_${h.replace(/\W+/g, '_')}`, hash: h, buttons: [...new Set(buttons)].slice(0, 30), saveMarks: marks, rag: 'PASS' };
  res.rows.push(row);
  console.log('PAGE', h, JSON.stringify(row.buttons), 'marks', marks);
}
await page.screenshot({ path: `${a.out}/shots/probe_${viewport}.png` }).catch(() => {});
res.meta = { links, console: log.consoleErrors.slice(0, 5), bad: log.badResponses.slice(0, 5) }; res.save();
await browser.close();
console.log('PROBE_DONE');
