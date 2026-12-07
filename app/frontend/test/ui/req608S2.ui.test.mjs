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
  const btn = page.getByRole('button', { name: 'Start run' }); // results#21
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

test('runs#5: the browser toggle is a 24px-high target sized to its label', () => withPage(async (page) => {
  const toggle = page.getByRole('button', { name: /Hide catalog browser|Browse catalogs/ });
  const tb = await toggle.boundingBox();
  const parent = await toggle.evaluate((el) => el.parentElement.getBoundingClientRect().width);
  assert.ok(tb.height >= 24, `toggle height ${tb.height}`);
  assert.ok(tb.width >= 24 && tb.width < parent, `toggle width ${tb.width} of ${parent}: sized to its label, not the whole column`); // sync REQ-520 70bfc6e51
}));

// REQ-608 s2 chunk 2: runs#6-#10 and results#18.
test('runs#6: the Tables header carries no internal "primary selection" suffix', () => withPage(async (page) => {
  assert.equal(await page.getByText('primary selection').count(), 0);
}));

test('runs#7: the checkbox says it reveals tables the person cannot read, with one helper line', () => withPage(async (page) => {
  const box = page.getByRole('checkbox', { name: "Show tables I can't read yet", exact: true });
  await box.waitFor();
  assert.match(await page.locator('#show-unreadable-help').innerText(), /ask for access/i, 'one helper line under the checkbox');
  assert.equal(await page.getByText('Show everything', { exact: true }).count(), 0);
}));

test('runs#8: Recent runs and the privacy note are visible icon buttons in the header, no More menu', () => withPage(async (page) => {
  assert.equal(await page.getByRole('button', { name: 'More' }).count(), 0, 'no More menu');
  for (const name of ['Recent runs', 'How go/inspire keeps your data private']) {
    const b = page.getByRole('button', { name });
    const bb = await b.boundingBox();
    assert.ok(bb && bb.width >= 24 && bb.height >= 24, `${name} is a visible target of 24px or more`);
  }
}));

test('runs#9: exactly one visible Get Started button on the page', () => withPage(async (page) => {
  const all = await page.getByRole('button', { name: 'Start run' }).all(); // results#21: the primary is named by the outcome
  let visible = 0;
  for (const b of all) if (await b.isVisible()) visible += 1;
  assert.equal(visible, 1);
}));

// REQ-608 s2 chunk 3: runs#11, results#19-#21 (results#19 and #20 repeat runs#5 and #6; proposal#3 is covered by c19Ux1Shell T-606-02).
test('runs#11: the Catalogs, Schemas and Tables lists share one height, also while Tables is empty', () => withPage(async (page) => {
  const lists = page.locator('[data-picker-list]');
  assert.equal(await lists.count(), 3);
  const h = [];
  for (let i = 0; i < 3; i += 1) h.push((await lists.nth(i).boundingBox()).height);
  assert.ok(Math.abs(h[0] - h[1]) < 1 && Math.abs(h[1] - h[2]) < 1, `list heights ${h.join(', ')}`);
}));

test('results#19: the "Hide catalog browser" toggle is at least 24px high', () => withPage(async (page) => {
  assert.ok((await page.getByRole('button', { name: 'Hide catalog browser' }).boundingBox()).height >= 24);
}));

test('results#20: no "primary selection" text anywhere on the page', () => withPage(async (page) => {
  assert.equal(await page.getByText(/primary selection/i).count(), 0);
}));

test('results#21: the footer primary is "Start run", not a second "Get Started"', () => withPage(async (page) => {
  assert.equal(await page.getByRole('button', { name: 'Start run' }).count(), 1);
  assert.equal(await page.getByRole('button', { name: 'Get Started', exact: true }).count(), 0);
}));

test('runs#10: the page title stays "Get Started" while the business name is typed', () => withPage(async (page) => {
  await page.waitForTimeout(700);
  assert.equal(await page.locator('h1').first().innerText(), 'Get Started');
  assert.equal(await page.getByText(/Discovering use cases for/).count(), 0);
}));

test('results#18: the discovery box is one line plus Privacy details, shorter than the cards', () => withPage(async (page) => {
  const panel = page.locator('[data-discovery-panel]');
  await panel.waitFor();
  assert.doesNotMatch(await panel.innerText(), /recommended/i);
  const card = await page.locator('[data-discovery-option]').first().boundingBox();
  const pb = await panel.boundingBox();
  assert.ok(pb.height < card.height, `box ${pb.height} is shorter than a card ${card.height}`);
  assert.equal(await panel.locator('summary').innerText(), 'Privacy details');
}));
