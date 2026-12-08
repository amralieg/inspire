import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-612 G9' / REQ-613: "Name the use cases for" is its own Advanced row, independent of any filter (manual or automatic); H5: the
// Generation instructions counter. With no filter every use case is renamed; with filters only the filtered ones; none when empty.
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const ORDERS = 'main.s.orders';
const COLUMNS = ['brand_name', 'total_sales'].map((column_name, i) => ({ column_name, data_type: i === 1 ? 'DOUBLE' : 'STRING', ordinal_position: i + 1 }));
const STATE = {
  catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] },
  columnsByTable: { [ORDERS]: COLUMNS }, valuesByColumn: { brand_name: ['Northwind', 'Costa'] },
  readinessByFilter: { Northwind: '120', Costa: '80' },
};
const ROW = /Name the use cases for/;
const labelBox = (page) => page.getByRole('textbox', { name: 'Use case label', exact: true });

async function pickOrders(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
}
async function openRow(page) {
  const row = page.getByRole('button', { name: ROW });
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
  await labelBox(page).waitFor({ timeout: 15000 });
}
async function addFilter(page, op, value) {
  await page.getByRole('button', { name: FOCUS }).click();
  await page.locator('[data-option-card="hand"]').click();
  const column = op === '>=' ? 'total_sales' : 'brand_name';
  await page.getByRole('searchbox', { name: 'Search column names' }).fill(column);
  await page.locator(`[data-column-hit="${column}"]`).first().waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: `Row filter on ${column} in orders` }).click();
  if (op === '>=') {
    await page.getByLabel(`Operator for ${column} in orders`).selectOption('>=');
    await page.getByLabel(`Value for ${column} in orders`).fill(value);
    await page.getByRole('button', { name: 'Add value' }).click();
  } else {
    await page.locator(`[data-scope-value="${value}"]`).click();
  }
  await page.getByRole('button', { name: 'Add filter' }).click();
}
const FOCUS = /Focus on part of your data/;
const launchOf = async (page, made) => {
  await idle(page);
  // sync results#21 fe2afb762: the Start primary is Start run (was Get Started).
  await page.getByRole('button', { name: 'Start run' }).click();
  await page.locator('[data-launch-run-unsaved]').click();
  await until(() => made.launches.length === 1, 'the launch was sent once');
  return made.launches[0].params;
};

test("G9' its own Advanced row, closed, summary Off; usable with Use all rows and no filter; the label is sent", async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await pickOrders(page);
    const row = page.getByRole('button', { name: ROW });
    assert.equal(await row.getAttribute('aria-expanded'), 'false', 'closed by default');
    assert.match(await row.innerText(), /Off/, 'the closed row says Off');
    assert.equal(await page.getByRole('checkbox', { name: /Use case labeling enhanced using filters/ }).count(), 0, 'no tick box: the row is the switch');
    await page.getByRole('button', { name: FOCUS }).click();
    assert.equal(await page.locator('[data-option-card="all"]').getAttribute('aria-checked'), 'true', 'the focus mode is all rows');
    await openRow(page);
    assert.equal(await labelBox(page).isDisabled(), false, 'usable with no filter and Use all rows');
    await labelBox(page).fill('Acme Cafe');
    assert.match(await row.innerText(), /Acme Cafe/, 'the closed row shows the label');
    const params = await launchOf(page, made);
    assert.deepEqual(JSON.parse(params['17_table_scope']), { use_case_label: 'Acme Cafe' }, 'the label is sent with no filter');
  } finally { await ui.close(); }
});

test("G9' a typed row filter does not prefill the label (REQ-125 via D-AMR-02: only Row Groups do); the person types one", async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await pickOrders(page);
    await addFilter(page, '=', 'Northwind');
    await openRow(page);
    assert.equal(await labelBox(page).inputValue(), '', 'a typed row filter does not prefill the label (old: prefilled Northwind)');
    await labelBox(page).fill('Northwind');
    const params = await launchOf(page, made);
    const sent = JSON.parse(params['17_table_scope']);
    assert.equal(sent.use_case_label, 'Northwind');
    assert.equal(sent[ORDERS].rows[0].values[0], 'Northwind');
  } finally { await ui.close(); }
});

test("G9' a range filter leaves the label empty and nothing is sent", async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await pickOrders(page);
    await addFilter(page, '>=', '100');
    await openRow(page);
    assert.equal(await labelBox(page).inputValue(), '', 'a range has no name to prefill');
    const params = await launchOf(page, made);
    assert.equal('use_case_label' in JSON.parse(params['17_table_scope']), false);
  } finally { await ui.close(); }
});

test("G9' clearing the label sends none, even with a row filter", async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await pickOrders(page);
    await addFilter(page, '=', 'Northwind');
    await openRow(page);
    await labelBox(page).fill('Northwind'); // REQ-125 via D-AMR-02: a typed row filter no longer prefills it (old: until prefilled)
    await labelBox(page).fill('');
    assert.match(await page.getByRole('button', { name: ROW }).innerText(), /Off/);
    const params = await launchOf(page, made);
    assert.equal('use_case_label' in JSON.parse(params['17_table_scope']), false, 'a cleared label is not sent');
  } finally { await ui.close(); }
});

test('H5 Generation instructions shows "N of 2000" and blocks typing past 2000', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    const box = page.getByPlaceholder(/Focus on fraud detection/);
    assert.equal(await box.getAttribute('maxlength'), '2000');
    await box.fill('x'.repeat(2001));
    await until(async () => (await box.inputValue()).length <= 2000, 'typing past 2000 is blocked');
    assert.equal((await box.inputValue()).length, 2000);
    await page.getByText('2000 of 2000').waitFor({ timeout: 5000 });
    await box.fill('hello');
    await page.getByText('5 of 2000').waitFor({ timeout: 5000 });
  } finally { await ui.close(); }
});
