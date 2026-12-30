// REQ-584: wizard joins by name. Start wizard to the Links step on tables whose keys share names; assert suggested joins, remove and restore one. Never launches.
// Usage: walk584.mjs --tables c.s.t1,c.s.t2,c.s.t3 --out DIR
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { expansions, tickTables } from './walkpick.mjs';
import { includeExcluded } from './nextGate.mjs';
const a = args(); const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean); const [CAT, SCH] = TABLES[0].split('.');
const res = results(out, { walk: 'walk584', tables: TABLES });
const browser = await launch(); let red = 0;
for (const VP of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
  const bodies = []; page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) bodies.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  const text = () => page.locator('body').innerText();
  const row = async (id, desc, fn) => {
    const m = mark(log); let ev = ''; let ok = true;
    try { ev = (await fn()) || ''; } catch (e) { ok = false; ev = `error: ${String(e.message).split('\n')[0].slice(0, 250)}`; }
    const d = since(log, m); const bad = d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length;
    await page.screenshot({ path: `${out}/shots/${id}_${VP}.png` }).catch(() => {});
    const v = ok && !bad ? 'PASS' : 'FAIL'; if (v === 'FAIL') red++;
    res.rows.push({ id: `${id}_${VP}`, verdict: v, desc, evidence: ev, ...d }); res.save(); console.log(id, VP, v, ev, JSON.stringify(d).slice(0, 300));
    return ok;
  };
  let go = await row('R584_01_home', 'open home, defaults endpoint answers, wizard not forced', async () => {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    writeFileSync(`${out}/served_assets_${VP}.txt`, assets.join('\n'));
    const def = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { s: r.status, t: (await r.text()).slice(0, 300) }; });
    if (def.s !== 200) throw new Error(`/api/defaults ${def.s} ${def.t}`);
    await page.getByRole('button', { name: 'Get Started' }).first().waitFor({ state: 'visible', timeout: 20000 });
    return `GET /api/defaults 200; Get Started visible; assets ${assets.join(',')}`;
  });
  const step = async (n) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.waitFor({ state: 'visible' }); for (let k = 0; k < 90 && !(await b.isEnabled()); k++) await page.waitForTimeout(2000); await b.click(); await settle(page, 2500); };
  if (go) go = await row('R584_02_data', 'Get Started, Start New Discovery, Data step, Let me choose, tick the fixture tables', async () => {
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Walk 584');
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await step(); if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await step(); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click({ timeout: 120000 }); await settle(page, 3000);
    await page.getByRole('button', { name: `Expand ${CAT}.${SCH}`, exact: true }).click(); await settle(page, 3000);
    await tickTables(page, TABLES); await settle(page, 2000); return `ticked ${TABLES.length} tables`;
  });
  if (go) go = await row('R584_03_classify', 'Classify step; include any table the classifier excluded', async () => {
    await step(); await page.locator('[data-wiz-step=tree]').waitFor({ state: 'visible' }); await page.waitForTimeout(4000);
    const moved = await includeExcluded(page, TABLES); return `included ${moved.length} excluded tables`;
  });
  if (go) go = await row('R584_04_links', 'Links step suggests the joins by name, for the selected tables', async () => {
    await step(); await page.locator('[data-wiz-step=links]').waitFor({ state: 'visible' });
    await page.locator('[data-wiz-joins]').waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForFunction(() => document.querySelectorAll('[data-wiz-joins] button[aria-label^="Remove "]').length > 0, null, { timeout: 120000 });
    const t = await page.locator('[data-wiz-joins]').innerText(); writeFileSync(`${out}/links_text_${VP}.txt`, t);
    const names = await page.locator('[data-wiz-joins] button[aria-label^="Remove "]').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label')));
    const has = (x, y) => names.some((n) => n.includes(x) && n.includes(y));
    if (!has('customers.customer_id', 'orders.customer_id')) throw new Error(`no customers-orders join by customer_id in: ${names.join(' | ')}`);
    if (!has('orders.product_id', 'products.product_id') && !has('products.product_id', 'orders.product_id')) throw new Error(`no orders-products join by product_id in: ${names.join(' | ')}`);
    return `suggested: ${names.join(' | ')}`;
  });
  if (go) go = await row('R584_05_remove', 'person removes a suggested join; it moves to Removed joins', async () => {
    const before = await page.locator('[data-wiz-joins] button[aria-label^="Remove "]').count();
    await page.locator('[data-wiz-joins] button[aria-label^="Remove "]').first().click(); await settle(page, 1500);
    const after = await page.locator('[data-wiz-joins] button[aria-label^="Remove "]').count();
    const restore = await page.locator('[data-wiz-joins] button[aria-label^="Restore "]').count();
    if (!(after === before - 1 && restore >= 1)) throw new Error(`before ${before} after ${after} restore buttons ${restore}`);
    return `kept ${before}->${after}, restore buttons ${restore}`;
  });
  if (go) go = await row('R584_06_restore', 'person restores the removed join', async () => {
    const n0 = await page.locator('[data-wiz-joins] button[aria-label^="Remove "]').count();
    await page.locator('[data-wiz-joins] button[aria-label^="Restore "]').first().click(); await settle(page, 1500);
    const n1 = await page.locator('[data-wiz-joins] button[aria-label^="Remove "]').count();
    if (n1 !== n0 + 1) throw new Error(`kept ${n0} -> ${n1}`); await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {}); return `kept ${n0}->${n1}; wizard cancelled, nothing launched`;
  });
  if (bodies.length) res.rows.push({ id: `bad_${VP}`, verdict: 'INFO', bodies });
  await context.close();
}
res.save(); await browser.close(); process.exit(red ? 1 : 0);
