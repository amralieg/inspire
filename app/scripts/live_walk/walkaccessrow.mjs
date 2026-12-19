// REQ-797/798/799 on the real Start wizard grid of the installed App. The walking identity reads every catalog, so the grid has no
// real no-access row: the walk adds ONE synthetic catalog the person cannot read to the real GET /api/catalogs answer, and answers
// POST /api/access-request and /api/access-request/check itself, so nothing is ever sent to a data owner. Everything else is the served bundle.
// Row ids: 797 the dialog tells the person the exact steps, 798 the Permissions page link ends activeTab=permissions and the steps say
// "Request permission", 799 Try again sits at the row (beside Request) and only re-checks.
import { checks } from './rowwalk.mjs';
const LOCKED = 'zz_walk_locked';
export async function openLockedRow(page, a) {
  a.obs = { opened: [], checkCalls: 0, offerCalls: 0, sendCalls: 0 };
  await page.route('**/api/catalogs?*', async (route) => {
    const res = await route.fetch(); const body = await res.json().catch(() => ({ catalogs: [] }));
    body.catalogs = [...(body.catalogs || []), { name: LOCKED, readable: false, inspire_readable: false }];
    await route.fulfill({ response: res, json: body });
  });
  // The check route answers both shapes the product sends: {objects} is Try again (readable now?), {statements} is the dialog's offer.
  await page.route('**/api/access-request/check', (route) => {
    let body = {}; try { body = JSON.parse(route.request().postData() || '{}'); } catch { /* an empty body */ }
    if (body.objects !== undefined) { a.obs.checkCalls++; return route.fulfill({ json: { results: [{ full_name: LOCKED, readable: false }] } }); }
    a.obs.offerCalls++;
    return route.fulfill({ json: { offered: false, reason: 'No destination for this walk', links: [{ type: 'CATALOG', full_name: LOCKED, url: `${new URL(page.url()).origin}/explore/data/${LOCKED}` }] } });
  });
  await page.route('**/api/access-request', (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    a.obs.sendCalls++;
    return route.fulfill({ json: { results: [{ full_name: LOCKED, sent: false, reason: 'No destination for this walk', statements: [`GRANT USE CATALOG ON CATALOG \`${LOCKED}\` TO \`someone\``] }] } });
  });
  await page.evaluate(() => { window.__opened = []; window.open = (...x) => { window.__opened.push(String(x[0])); return null; }; });
  await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
  await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
  const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.waitFor({ timeout: 20000 }); await b.click(); await page.waitForTimeout(2500); };
  await next();
  if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
  await page.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
  await page.locator('[data-wiz-kind=choose]').click();
  await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(3000);
  const tog = page.locator('[data-grid-locked-toggle]');
  if (await tog.count() && (await tog.first().getAttribute('aria-expanded')) !== 'true') { await tog.first().click(); await page.waitForTimeout(800); }
  const row = page.locator(`[data-grid-row="${LOCKED}"]`);
  await row.waitFor({ timeout: 30000 });
  a.obs.rowState = await row.getAttribute('data-grid-state');
  await row.getByRole('button', { name: 'Request Access', exact: true }).click();
  await page.waitForTimeout(3000);
  // Request on the row raises the Permission Required dialog (the product's own flow); the person clicks Request access in it and the steps appear.
  const dlg = page.locator('[data-permission-dialog]');
  await dlg.waitFor({ timeout: 20000 });
  if (a.useDialog) {
    await dlg.locator('[data-request-access]').click({ timeout: 20000 });
    await page.locator('[data-request-steps]').first().waitFor({ timeout: 20000 });
    a.obs.steps = (await page.locator('[data-request-steps]').first().innerText()).replace(/\s+/g, ' ');
    await dlg.getByRole('button', { name: 'Open the Permissions page' }).click({ timeout: 20000 });
    await page.waitForTimeout(800);
    a.obs.opened = await page.evaluate(() => window.__opened);
  }
  await page.keyboard.press('Escape'); // closes the dialog; the row is clickable again
  await dlg.waitFor({ state: 'detached', timeout: 20000 });
  a.obs.afterRow = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
  a.obs.tryAgain = await row.getByRole('button', { name: 'Try again', exact: true }).count();
  if (!a.useDialog && a.obs.tryAgain) { await row.getByRole('button', { name: 'Try again', exact: true }).click({ timeout: 20000 }); await page.waitForTimeout(2500); a.obs.afterTry = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300); }
  return row;
}
export const common = (o, c) => { console.log('obs', JSON.stringify(o)); c.ok(o.rowState === 'person', `synthetic no-access row not shown as No access (state ${o.rowState})`); };
export { checks };
