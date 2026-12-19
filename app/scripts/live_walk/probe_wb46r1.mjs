// wb46r1 probe: open the Data step, expand catalog and schema, dump grid rows and states for the fixture tables. Read-only.
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args();
const [CAT, SCH] = String(a.tables || '..').split(',')[0].split('.');
mkdirSync(`${a.out}/shots`, { recursive: true });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const out = { steps: [] };
const rows = () => page.locator('[data-grid-row]').evaluateAll((es) => es.map((e) => `${e.getAttribute('data-grid-row')}|${e.getAttribute('data-grid-state') || ''}`));
try {
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
  await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2000);
  if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2000); }
  await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
  await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
  out.afterLoad = await rows();
  await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 5000);
  out.afterCat = await rows();
  out.expandButtons = await page.getByRole('button', { name: /^Expand / }).evaluateAll((es) => es.map((e) => e.getAttribute('aria-label')));
  await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click();
  for (const s of [5, 15, 30, 60, 120]) { await page.waitForTimeout(s * 1000 - (out.t || 0)); out.t = s * 1000; out[`rows_${s}s`] = await rows(); }
  out.text = (await page.locator('body').innerText()).slice(0, 2500);
  await page.screenshot({ path: `${a.out}/shots/probe_data_step.png` });
} catch (e) { out.error = String(e); }
writeFileSync(`${a.out}/probe.json`, JSON.stringify(out, null, 1));
await browser.close();
