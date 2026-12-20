// c121a2 shared steps: drive the Start wizard to the Filters step (Data > Classify > Links > Filters) on the walked App, then open the Relationships / column-search section.
// Used by walkreq371.mjs, walkreq372.mjs, walkreq376.mjs. Row args: --tables cat.schema.t1,cat.schema.t2 (two readable tables).
import { settle } from './walklib.mjs';
import { expandSchemaName, tickTables, waitNextEnabled } from './walkpick.mjs';

export const DEFAULT_TABLES = 'amr_ali_cat_02.c98_c104w04_fx.customers,amr_ali_cat_02.c98_c104w04_fx.orders';
export const tablesOf = (a) => String(a.tables || DEFAULT_TABLES).split(',').filter(Boolean);

async function next(page, label) {
  const b = page.getByRole('button', { name: 'Next', exact: true });
  await waitNextEnabled(page, b, label);
  await b.click(); await settle(page, 2500);
}

export async function driveToFilters(page, a, until = 'filters') {
  const tables = tablesOf(a); const [cat, sch] = tables[0].split('.');
  await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }); await settle(page, 3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 }); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
  if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
  await next(page, 'start');
  if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(page, 'path'); }
  await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
  await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
  const expandCat = page.getByRole('button', { name: `Expand ${cat}`, exact: true });
  await expandCat.waitFor({ timeout: 120000 }); await expandCat.click(); await settle(page, 3000);
  await page.getByRole('button', { name: expandSchemaName(sch) }).click(); await settle(page, 3000);
  await tickTables(page, tables); await settle(page, 2000);
  await next(page, 'data'); await page.locator('[data-wiz-step=tree]').waitFor({ timeout: 60000 }); await page.waitForTimeout(4000);
  // Classify may call a walk table technical: include it as a user would (Select all keeps every table).
  const all = page.getByRole('button', { name: 'Select all', exact: true }).first();
  if (await all.count()) await all.click().catch(() => {});
  await next(page, 'classify'); await page.locator('[data-wiz-step=links]').waitFor({ timeout: 60000 });
  if (until === 'links') { await page.locator('[data-wiz-join-add]').click({ timeout: 90000 }); await page.locator('[data-relationships]').waitFor({ timeout: 90000 }); return tables; }
  await next(page, 'links'); await page.locator('[data-wiz-step=filters]').waitFor({ timeout: 60000 });
  return tables;
}

// Advanced Settings > Focus on part of your data > Set filters by hand: shows the Relationships section and the column search.
export async function openByHand(page) {
  const adv = page.getByRole('button', { name: /Advanced Settings/ }).first();
  if (await adv.count() && await adv.getAttribute('aria-expanded') === 'false') await adv.click();
  const focus = page.getByRole('button', { name: /^Focus on part of your data/ }).first();
  if (await focus.count() && await focus.getAttribute('aria-expanded') === 'false') await focus.click();
  await page.getByRole('radio', { name: /^Set filters by hand/ }).click(); await page.waitForTimeout(800);
}
