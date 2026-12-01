// REQ-608 s2 chunk 1: runs#1-#5 on the Get Started page (LaunchPage).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const STATE = { catalogs: ['main', 'other'], schemas: { main: ['s', 't'], other: ['u'] }, tables: { 'main.s': ['orders', 'salaries'], 'main.t': ['stock'], 'other.u': ['x'] } };
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';

async function pickCatalog(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').waitFor();
}

async function withPage(fn) {
  const ui = await openUi('launch', STATE);
  try { await ui.page.setViewportSize({ width: 1280, height: 700 }); await pickCatalog(ui.page); await fn(ui.page); } finally { await ui.close(); }
}

test('runs#1: the basket is the one summary; no green Metadata Selected bar', () => withPage(async (page) => {
  await page.getByText('Selected Metadata', { exact: true }).waitFor();
  assert.equal(await page.getByText('Metadata Selected', { exact: true }).count(), 0);
}));

test('runs#2: Get Started stays put while picks are added, inside the viewport', () => withPage(async (page) => {
  const btn = page.getByRole('button', { name: 'Get Started' });
  const top1 = (await btn.boundingBox()).y;
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="salaries"]').click();
  await page.locator('button[title="orders"]').click();
  const top2 = (await btn.boundingBox()).y;
  assert.equal(top2, top1, 'Get Started does not move');
  assert.ok(top2 + 40 <= 700, `Get Started is inside the viewport (top ${top2})`);
}));

test('runs#3: the whole-catalog warning shows once, one line, under the browser, with a Why? disclosure', () => withPage(async (page) => {
  const warn = page.locator('[role=status]').filter({ hasText: 'whole catalog' });
  assert.equal(await warn.count(), 1, 'shows once');
  const wb = await warn.boundingBox();
  assert.ok(wb.height < 90, `warning height ${wb.height}`);
  const list = await page.locator('button[title="s"]').boundingBox();
  assert.ok(wb.y > list.y, 'sits under the browser lists');
  const why = warn.locator('details');
  assert.equal(await why.count(), 1, 'Why? disclosure');
  assert.equal(await why.evaluate((d) => d.open), false);
  assert.equal(await why.locator('summary').innerText(), 'Why?');
}));

test('runs#4: the basket is neutral, red is not used as selection state', () => withPage(async (page) => {
  const basket = page.getByText('Selected Metadata', { exact: true });
  const cls = await basket.evaluate((el) => el.closest('div.rounded-lg').className + ' ' + el.className);
  assert.doesNotMatch(cls, /db-red/);
}));

test('runs#5: the browser toggle is a 24px-high, full-width target', () => withPage(async (page) => {
  const toggle = page.getByRole('button', { name: /Hide catalog browser|Browse catalogs/ });
  const tb = await toggle.boundingBox();
  const parent = await toggle.evaluate((el) => el.parentElement.getBoundingClientRect().width);
  assert.ok(tb.height >= 24, `toggle height ${tb.height}`);
  assert.ok(tb.width >= parent - 1, `toggle width ${tb.width} of ${parent}`);
}));
