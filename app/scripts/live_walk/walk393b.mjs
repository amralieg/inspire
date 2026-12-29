// REQ-393 gap (REQ-311/313/408): the Permission Required dialog on the installed App: the Copy button puts exactly the GRANT statements on the
// clipboard, and the statement box is height-bounded and scrolls. The dialog is opened through the real Launch page: the browser asks the App's
// own /api/run/check, and this walk answers that one request with a list of missing grants (the only stubbed call; everything else is live).
// Usage: walk393b.mjs <name> -- [--table catalog.schema.table]   (default samples.nyctaxi.trips)
import { writeFileSync } from 'node:fs';
import { SCREENS, checks } from './rowwalk.mjs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { permissionStatement } from './permissionStatements.mjs';

const a = args();
const [CAT, SCH, TBL] = String(a.table || 'samples.nyctaxi.trips').split('.');
const SP = '11111111-2222-3333-4444-555555555555';
const MANY = Array.from({ length: 60 }, (_, i) => permissionStatement('selectTableQuoted', { cat: CAT, sch: SCH, table: `t${i}`, sp: SP }));
const GRANTS = [permissionStatement('useCatalog', { cat: CAT, sp: SP }), permissionStatement('useSchema', { cat: CAT, sch: SCH, sp: SP }), ...MANY];
const EXPECT = GRANTS.map((s) => `${s};`).join('\n');
const res = results(a.out, { walk: 'REQ-393-gap' });
const browser = await launch();
let red = 0;
for (const viewport of a.viewport ? [a.viewport] : SCREENS) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(APP).origin }).catch(() => {});
  const c = checks();
  const row = { id: `REQ-393_${viewport}`, viewport, title: 'Permission dialog Copy text and scrollable statement box' };
  await page.route('**/api/run/check', (route) => route.fulfill({ status: 200, contentType: 'application/json',
    body: JSON.stringify({ ok: true, permissions: [{ statements: GRANTS, principal: SP, why: `Discover reads ${CAT}.${SCH}.${TBL} as the App, and the App cannot read it yet.` }] }) }));
  try {
    await page.goto(APP + '/#/launch', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    row.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
    await page.locator(`button[title="${CAT}"]`).click(); await settle(page, 2500);
    await page.locator(`button[title="${SCH}"]`).click(); await settle(page, 2500);
    await page.locator(`button[title="${TBL}"]`).click(); await settle(page, 3000);
    const start = page.getByRole('button', { name: 'Start run' });
    await start.waitFor({ timeout: 30000 });
    for (let k = 0; k < 40 && await start.isDisabled(); k++) await page.waitForTimeout(1500);
    await start.click();
    await page.locator('[data-launch-run-unsaved]').click();
    const dialog = page.locator('[data-permission-dialog=""]');
    await dialog.waitFor({ timeout: 20000 });
    await dialog.locator('details[data-permission-advanced=""]').evaluate((el) => { el.open = true; });
    const copy = dialog.getByRole('button', { name: 'Copy', exact: true });
    c.ok(await copy.count() === 1, 'no Copy button in the dialog');
    await copy.click();
    await dialog.getByRole('button', { name: 'Copied' }).waitFor({ timeout: 10000 }).catch(() => c.ok(false, 'button did not say Copied'));
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    row.copiedLines = copied.split('\n').length;
    c.ok(copied === EXPECT, `clipboard text differs from the GRANT statements (got ${copied.length} chars, ${row.copiedLines} lines, want ${EXPECT.length})`);
    const box = dialog.locator('[data-permission-box=""]');
    const st = await box.evaluate((el) => ({ overflowY: getComputedStyle(el).overflowY, maxHeight: getComputedStyle(el).maxHeight, scroll: el.scrollHeight, client: el.clientHeight }));
    row.box = st;
    c.ok(st.overflowY === 'auto', `box overflowY ${st.overflowY}`);
    c.ok(st.maxHeight !== 'none', 'box has no max height');
    c.ok(st.scroll > st.client, `box does not overflow (scroll ${st.scroll} client ${st.client})`);
    const dlg = await dialog.locator('[role=dialog]').first().boundingBox();
    row.dialogBox = dlg; c.ok(!dlg || dlg.height <= (viewport === 'laptop' ? 800 : 900), 'dialog taller than the viewport');
    await box.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    const lastShown = await box.evaluate((el) => el.scrollTop > 0);
    c.ok(lastShown, 'statement box did not scroll');
  } catch (e) { c.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); row.pageText = (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 800); }
  row.failures = c.failures;
  row.shot = `shots/REQ-393_${viewport}.png`;
  await page.screenshot({ path: `${a.out}/${row.shot}` }).catch(() => {});
  Object.assign(row, { consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses });
  row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${row.id} failures=${row.failures.join(' | ')} console=${log.consoleErrors.length} bad=${log.badResponses.join(',')} assets=${(row.assets || []).join(',')} box=${JSON.stringify(row.box)} copiedLines=${row.copiedLines}`);
  res.rows.push(row); res.save();
  await context.close();
}
await browser.close();
process.exit(red ? 1 : 0);
