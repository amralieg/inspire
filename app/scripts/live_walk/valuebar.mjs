// REQ-443 live walk: the bulk value run keeps going in the background; the bar above the use case cards shows progress, Open, Stop / Dismiss.
// Usage: valuebar.mjs --out DIR --session ID --vp desktop|laptop. Rows: B01 bar appears and counts, B02 Open scrolls to the case being calculated, B03 run ends, Dismiss clears the bar.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';

const a = args(); const out = a.out; const session = a.session; const vp = a.vp || 'desktop';
const res = results(out, { walk: 'valuebar', phase: 'valuebar', session });
const browser = await launch();
const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
const { page, log } = ctx;
const meta = {}; const save = () => { res.meta = meta; res.save(); };
const bar = page.locator('[data-value-run-progress]');
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport: vp, theme: 'light' };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 800);
  r.shot = `shots/${id}_${vp}_light.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length || r.failedRequests.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); save(); console.log(`${r.rag} ${id} ${vp} ${r.error || ''}`);
}
await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ state: 'visible', timeout: 60000 });
meta.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
writeFileSync(`${out}/served_assets_${vp}.txt`, meta.assets.join('\n'));
await row('B01_bar', 'Select all, Calculate value for N: the progress bar shows above the cards while the run goes on', async () => {
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await page.getByRole('button', { name: /^Calculate value for \d+/ }).click();
  const dlg = page.locator('[role=dialog]');
  if (await dlg.count()) { await dlg.getByText(/^All \d+, from the defaults/).click(); await dlg.getByRole('button', { name: /^Calculate \d+/ }).click(); }
  await bar.waitFor({ state: 'visible', timeout: 60000 });
  const pb = bar.getByRole('progressbar');
  const now = await pb.getAttribute('aria-valuenow'); const max = await pb.getAttribute('aria-valuemax');
  const label = (await bar.locator('[data-value-run-label]').innerText()).replace(/\s+/g, ' ');
  const btns = await bar.getByRole('button').allInnerTexts();
  if (!btns.includes('Open')) throw new Error(`no Open button: ${btns}`);
  const top = await bar.evaluate((el) => el.getBoundingClientRect().top);
  return { label, valuenow: now, valuemax: max, buttons: btns, barTop: Math.round(top) };
});
await row('B02_open', 'Open takes you to the use case being calculated', async () => {
  await bar.getByRole('button', { name: 'Open' }).click(); await page.waitForTimeout(800);
  const n = await page.locator('[data-value-run-opened]').count();
  if (!n) throw new Error('Open marked no card');
  return { openedCards: n };
});
await row('B03_end', 'The run ends: Dismiss clears the bar', async () => {
  const t0 = Date.now();
  while (Date.now() - t0 < 240000 && !(await bar.getByRole('button', { name: 'Dismiss' }).count())) await page.waitForTimeout(3000);
  const label = (await bar.locator('[data-value-run-label]').innerText()).replace(/\s+/g, ' ');
  if (!(await bar.getByRole('button', { name: 'Dismiss' }).count())) return { rag: 'FAIL', error: `run still going after 240s: ${label}` };
  await page.screenshot({ path: `${out}/shots/B03_end_before_dismiss_${vp}_light.png` });
  await bar.getByRole('button', { name: 'Dismiss' }).click(); await page.waitForTimeout(500);
  if (await bar.count()) throw new Error('bar still shown after Dismiss');
  return { finalLabel: label };
});
save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
