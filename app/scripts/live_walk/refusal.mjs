// REQ C70-READREFUSAL-WORDING: the wizard Data step for a person who cannot read a ticked table. Records /api/run/check bodies and the visible refusal text.
// Usage: refusal.mjs --out DIR --tables cat.schema.table [--vp desktop|laptop]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = TABLES[0].split('.');
const res = results(out, { walk: 'refusal' });
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const { page, log } = ctx;
const checks = [];
page.on('response', async (r) => { const u = new URL(r.url()); if (u.host === new URL(APP).host && /\/api\/run\/check/.test(u.pathname)) checks.push(`${r.status()} ${r.request().method()} ${u.pathname}: ${(await r.text().catch(() => '')).slice(0, 600)}`); });
const text = () => page.locator('body').innerText();
const m0 = mark(log); const r = { id: 'R01_refusal', viewport: a.vp || 'desktop' };
try {
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill('Refusal walk');
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await next.click(); await settle(page, 2500);
  await page.locator('[data-wiz-path=discover]').click();
  await next.click(); await settle(page, 2500);
  await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
  await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
  await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(page, 3000);
  for (const t of TABLES) await page.getByRole('checkbox', { name: t, exact: true }).check();
  await settle(page, 3000);
  r.clicked = 'Get Started, Start New Discovery, Next, Discover path, Next, Let me choose, expand catalog and schema, tick table';
  r.nextDisabledAfterTick = await next.isDisabled();
  if (!r.nextDisabledAfterTick) { await next.click().catch(() => {}); await settle(page, 4000); }
  await page.waitForTimeout(8000);
  r.bodyText = (await text()).replace(/\n+/g, ' / ').slice(0, 2500);
  r.refusalVisible = /You can.t read \d+ source tables?/.test(r.bodyText);
  r.blamesApp = /The App cannot|go\/inspire cannot/i.test(r.bodyText);
  r.urlAfter = page.url().replace(APP, '');
} catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.bodyText = (await text().catch(() => '')).replace(/\n+/g, ' / ').slice(0, 2500); }
r.shot = `shots/R01_refusal_${r.viewport}_light.png`;
await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
Object.assign(r, since(log, m0)); r.checks = checks;
r.rag = !r.error && r.refusalVisible && !r.blamesApp ? 'PASS' : 'FAIL';
res.rows.push(r); res.save(); writeFileSync(`${out}/refusal_text.txt`, r.bodyText || '');
console.log(`R01 ${r.rag} refusalVisible=${r.refusalVisible} blamesApp=${r.blamesApp} err=${r.error || ''} checks=${checks.join(' | ')}`);
await browser.close();
