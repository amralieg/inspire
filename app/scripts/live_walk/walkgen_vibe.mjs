// REQ-800 vibe step: on an MVP that is built, open "Add or change features", type one vibe, click Add vibe, click Rebuild, wait for the rebuild, report the App link.
// --session ID [--uc ID] --out DIR [--vp desktop|laptop] [--vibe "text"] [--wait-min 40]. Row id VIBE_<vp>. Rerun walkgen_app.mjs on the printed link to prove the App still works.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const vp = a.vp || 'desktop';
const vibe = a.vibe || 'Add a column showing the record age in days to the main table.';
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: vp });
const m = mark(log); const r = { id: `VIBE_${vp}`, vp }; const shot = (n) => page.screenshot({ path: `${out}/VIBE_${vp}_${n}.png` }).catch(() => {});
try {
  await page.goto(`${APP}/#/build/${a.session}${a.uc ? `/${a.uc}` : ''}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
  const open = page.locator('[data-vibe-features]').first(); await open.waitFor({ timeout: 90000 });
  const before = await page.locator('[data-open-app]').first().getAttribute('href').catch(() => null);
  await open.click();
  const dlg = page.locator('[data-vibe-features-dialog]'); await dlg.waitFor({ timeout: 30000 });
  const box = dlg.locator('textarea').first(); await box.fill(vibe); await page.waitForTimeout(1500); await shot('typed');
  await dlg.getByRole('button', { name: 'Add vibe' }).click(); await dlg.locator('[data-rebuild]').waitFor({ timeout: 30000 }); await page.waitForTimeout(1000); await shot('added');
  const rb = dlg.locator('[data-rebuild]'); for (let i = 0; i < 20 && (await rb.isDisabled()); i++) await page.waitForTimeout(2000);
  await rb.click(); await page.waitForTimeout(6000); await shot('rebuilding');
  const waits = [];
  const end = Date.now() + (Number(a['wait-min'] || 40) * 60000); let after = before, state = '';
  while (Date.now() < end) {
    await page.waitForTimeout(30000);
    await page.goto(`${APP}/#/build/${a.session}${a.uc ? `/${a.uc}` : ''}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await settle(page, 6000);
    state = (await page.locator('body').innerText()).slice(0, 4000); after = await page.locator('[data-open-app]').first().getAttribute('href').catch(() => null);
    waits.push(`${new Date().toISOString()} building=${/Building|Rebuilding|Working/i.test(state)} app=${after ? 'yes' : 'no'}`);
    if (!/Building|Rebuilding|Working on/i.test(state) && waits.length > 2) break;
  }
  writeFileSync(`${out}/VIBE_${vp}_page.txt`, state); writeFileSync(`${out}/VIBE_${vp}_waits.txt`, waits.join('\n')); await shot('done');
  const landed = !!after && !/Not in the live|did not|failed/i.test(state);
  r.detail = `vibe "${vibe.slice(0, 80)}" typed in Add or change features, Rebuild clicked, ${waits.length} polls; app link ${after ? 'present' : 'missing'}`; r.appUrlChanged = after !== before; r.appUrl = after; r.rag = landed ? 'PASS' : 'FAIL';
} catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.rag = 'FAIL'; }
Object.assign(r, since(log, m)); if (r.consoleErrors?.length || r.pageErrors?.length || r.badResponses?.length) r.rag = 'FAIL';
writeFileSync(`${out}/VIBE_${vp}.json`, JSON.stringify(r, null, 1)); console.log(r.rag, r.id, r.detail || r.error || '');
await browser.close();
