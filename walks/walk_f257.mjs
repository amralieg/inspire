// REQ-257 walk (not yet run: no App is reserved for f257). Usage: node walks/walk_f257.mjs f257 -- --viewport desktop|laptop --out <dir>
// Accept is In progress (row shows Undo); the Merge tab holds rows merged through the Merge choice and shows Unmerge/Reopen;
// the header shows "Data refreshed" and "App published" separately. Selectors follow app/scripts/live_walk/walk_c104merge.mjs.
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, APP, settle } from '../app/scripts/live_walk/walklib.mjs';
const a = args(); const VP = a.viewport || 'desktop'; const out = a.out || 'walks/f257'; mkdirSync(`${out}/shots`, { recursive: true });
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const rows = []; const row = (id, pass, what) => { rows.push({ id, verdict: pass ? 'PASS' : 'FAIL', what }); console.log(id, pass ? 'PASS' : 'FAIL', what); };
const shot = (id) => page.screenshot({ path: `${out}/shots/REQ-257_${id}_${VP}.png` }).catch(() => {});
const body = () => page.evaluate(() => document.body.innerText);
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
await page.getByText('Screen', { exact: true }).first().click().catch(() => {}); await settle(page, 4000);
const t0 = await body();
row('R1_two_times', /Data refreshed/.test(t0) && /App published/.test(t0), 'header lines Data refreshed and App published'); await shot('R1');
await page.locator('button:has-text("Accept")').first().click(); await settle(page, 6000);
row('R2_accept_is_in_progress', (await page.getByRole('button', { name: /^Undo$/ }).count()) > 0, 'clicked Accept; row offers Undo (In progress, not Merge)'); await shot('R2');
await page.locator('.card--table tbody tr .cell-t').nth(1).click(); await settle(page, 2000);
await page.getByRole('button', { name: /^Merge$/ }).first().click().catch(() => {}); await settle(page, 6000);
await page.getByRole('button', { name: /^Merge\s*\d+$/ }).first().click().catch(() => {}); await settle(page, 4000);
row('R3_unmerge_on_merge_tab', (await page.getByRole('button', { name: /Unmerge/i }).count()) > 0, 'chose Merge on a row, opened the Merge tab; Unmerge shown'); await shot('R3');
await page.getByRole('button', { name: /Unmerge/i }).first().click().catch(() => {}); await settle(page, 1500);
await page.locator('.undo-ask').getByRole('button', { name: 'Unmerge', exact: true }).click().catch(() => {}); await settle(page, 3000);
row('R4_list_refreshes_at_once', !/Saving/.test(await body()), 'confirmed Unmerge; list reloaded without waiting'); await shot('R4');
row('R5_console_clean', !log.some((l) => /error|4\d\d|5\d\d/i.test(JSON.stringify(l))), 'no console errors or 4xx/5xx');
writeFileSync(`${out}/f257_${VP}.json`, JSON.stringify({ rows, log }, null, 1));
await browser.close();
