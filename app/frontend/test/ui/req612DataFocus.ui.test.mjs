import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-612 G1 (Advanced row "Focus on part of your data", closed, summary on the row) and G2 (three icon cards pick how rows are kept).
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const COLUMNS = ['brand_name', 'location'].map((column_name, i) => ({ column_name, data_type: 'STRING', ordinal_position: i + 1 }));
const STATE = {
  catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] },
  columnsByTable: { 'main.s.orders': COLUMNS }, valuesByColumn: { brand_name: ['Northwind', 'Costa'] },
};
const FOCUS = /Focus on part of your data/;

async function pickOrders(page) {
  await page.getByPlaceholder(BUSINESS).fill('Acme');
  await page.locator('button[title="main"]').click();
  await page.locator('button[title="s"]').click();
  await page.locator('button[title="orders"]').click();
  await idle(page);
  await page.getByRole('button', { name: /Advanced Settings/ }).click();
}

test('G1 the row is "Focus on part of your data", closed by default, with its summary on the closed row', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await pickOrders(page);
    assert.equal(await page.getByRole('button', { name: /Data Management \(optional\)/ }).count(), 0, 'the old title is gone');
    const row = page.getByRole('button', { name: FOCUS });
    assert.equal(await row.getAttribute('aria-expanded'), 'false', 'closed by default');
    assert.match(await row.innerText(), /All rows/, 'the closed row says what is set');
  } finally { await ui.close(); }
});

test('G2 three icon cards: Use all rows is the default; by hand shows the column search; the row summary follows the pick', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await pickOrders(page);
    const row = page.getByRole('button', { name: FOCUS });
    await row.click();
    const cards = page.locator('[data-option-cards] [role="radio"]');
    assert.deepEqual(await cards.evaluateAll((els) => els.map((e) => e.querySelector('span.text-sm')?.textContent)),
      ['No profile', 'Use all rows', 'Describe what to keep', 'Set filters by hand']); // sync proposal#22 6c0f9f9c3 (profile cards also match span.text-sm)
    assert.equal(await page.locator('[data-option-card="all"]').getAttribute('aria-checked'), 'true', 'default is all rows');
    assert.equal(await page.getByRole('searchbox', { name: 'Search column names' }).count(), 0, 'no column search while all rows');
    await page.locator('[data-option-card="hand"]').click();
    await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
    assert.match(await row.innerText(), /By hand/);
    await page.locator('[data-option-card="describe"]').click();
    assert.equal(await page.getByRole('searchbox', { name: 'Search column names' }).count(), 0, 'describe does not show the column search');
    assert.match(await row.innerText(), /Describe/);
    await page.locator('[data-option-card="all"]').click();
    assert.match(await row.innerText(), /All rows/);
  } finally { await ui.close(); }
});

test('G2b "Use all rows" keeps the hand-set filters: the launch sends none while all rows, and by hand shows them again', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await pickOrders(page);
    await page.getByRole('button', { name: FOCUS }).click();
    await page.locator('[data-option-card="hand"]').click();
    await page.getByRole('searchbox', { name: 'Search column names' }).fill('brand_name');
    await page.locator('[data-column-hit="brand_name"]').first().waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: 'Row filter on brand_name in orders' }).click();
    await page.locator('[data-scope-value="Costa"]').click();
    await page.getByRole('button', { name: 'Add filter' }).click();
    assert.equal(await page.locator('[data-filters-in-use] [data-scope-condition="brand_name"]').count(), 1);
    await page.locator('[data-option-card="all"]').click();
    await page.locator('[data-option-card="hand"]').click();
    await page.locator('[data-filters-in-use] [data-scope-condition="brand_name"]').waitFor({ timeout: 15000 });
    await page.locator('[data-option-card="all"]').click();
    await idle(page);
    await page.getByRole('button', { name: 'Start run' }).click(); // sync results#21 fe2afb762
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => made.launches.length === 1, 'the launch was sent once');
    assert.equal('17_table_scope' in made.launches[0].params, false, 'all rows sends no filters');
  } finally { await ui.close(); }
});

// REQ-612 G3 (describe + Find filters), G4 (a card per filter), G5 (ask when words match many values; no match warns).
const COSTA = { table: 'main.s.orders', column: 'brand_name', op: '=', values: ['Costa'], maybe: [], why: 'brand_name has 2 brands; Costa matches.', suggestions: ['Northwind'] };
async function describeWith(page, reply, text = 'only Costa') {
  const sent = [];
  await page.route('**/api/inspire/implement/describe-focus*', async (route) => { sent.push(route.request().postDataJSON()); await route.fulfill({ json: reply }); });
  await pickOrders(page);
  await page.getByRole('button', { name: FOCUS }).click();
  await page.locator('[data-option-card="describe"]').click();
  await page.getByRole('textbox', { name: 'Describe the rows to keep' }).fill(text);
  await page.getByRole('button', { name: 'Find filters' }).click();
  return sent;
}

test('G3 Find filters is outlined, disabled until words are typed, and posts the description with the tables', async () => {
  const ui = await openUi('launch', STATE);
  const { page } = ui;
  try {
    await pickOrders(page);
    await page.getByRole('button', { name: FOCUS }).click();
    await page.locator('[data-option-card="describe"]').click();
    assert.equal(await page.getByRole('button', { name: 'Find filters' }).isDisabled(), true, 'disabled with no words');
    await page.unrouteAll();
    const sent = [];
    await page.route('**/api/inspire/implement/describe-focus*', async (route) => { sent.push(route.request().postDataJSON()); await route.fulfill({ json: { filters: [COSTA], label: 'Costa', tables: ['main.s.orders'] } }); });
    await page.getByRole('textbox', { name: 'Describe the rows to keep' }).fill('only Costa');
    await page.getByRole('button', { name: 'Find filters' }).click();
    await page.locator('[data-focus-filter]').waitFor({ timeout: 15000 });
    assert.deepEqual(sent, [{ description: 'only Costa', tables: ['main.s.orders'] }]);
  } finally { await ui.close(); }
});

test('G4 each filter is a card: table, column, chips, rows kept with a bar, why; the tick and chip x change what the run reads', async () => {
  const ui = await openUi('launch', { ...STATE, readinessByFilter: { Costa: '80' } });
  const { page, made } = ui;
  try {
    await describeWith(page, { filters: [{ ...COSTA, values: ['Costa', 'Northwind'], op: 'in' }], label: '', tables: ['main.s.orders'] });
    const card = page.locator('[data-focus-filter="main.s.orders"]');
    await card.waitFor({ timeout: 15000 });
    assert.match(await card.innerText(), /orders/);
    assert.match(await card.innerText(), /brand_name/);
    assert.match(await card.innerText(), /Why: brand_name has 2 brands/);
    await card.getByRole('button', { name: 'Remove Northwind from brand_name' }).click();
    await card.getByText(/Keeps 80 of 1,200 rows \(7%\)/).waitFor({ timeout: 15000 });
    assert.equal(await card.locator('[role="progressbar"]').count(), 1, 'a bar');
    await card.getByRole('button', { name: 'Add Northwind to brand_name in orders' }).waitFor();
    await card.getByRole('checkbox', { name: /Use the filter on brand_name in orders/ }).uncheck();
    await idle(page);
    await page.getByRole('button', { name: 'Start run' }).click(); // sync results#21 fe2afb762
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => made.launches.length === 1, 'sent');
    assert.equal('17_table_scope' in made.launches[0].params, false, 'a switched-off filter is not read');
  } finally { await ui.close(); }
});

test('G4 a ticked filter reaches the one scope list; a table with no match keeps every row', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await describeWith(page, { filters: [COSTA], label: '', tables: ['main.s.orders', 'main.s.returns'] });
    await page.locator('[data-focus-filter="main.s.orders"]').waitFor({ timeout: 15000 });
    assert.match(await page.locator('[data-focus-nomatch="main.s.returns"]').innerText(), /keeps every row/);
    await idle(page);
    await page.getByRole('button', { name: 'Start run' }).click(); // sync results#21 fe2afb762
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => made.launches.length === 1, 'sent');
    assert.deepEqual(JSON.parse(made.launches[0].params['17_table_scope'])['main.s.orders'].rows, [{ column: 'brand_name', op: '=', values: ['Costa'] }]);
  } finally { await ui.close(); }
});

test('G5 several matches ask first with go/inspire picks ticked; nothing is read until Use these values; no match warns', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await describeWith(page, { filters: [{ ...COSTA, values: ['Costa'], maybe: ['Northwind'] }], label: '', tables: ['main.s.orders'] }, 'coffee');
    const ask = page.getByRole('group', { name: 'Which brand_name values did you mean?' });
    await ask.waitFor({ timeout: 15000 });
    assert.equal(await ask.getByRole('checkbox', { name: 'Costa' }).isChecked(), true);
    await ask.getByRole('checkbox', { name: 'Northwind' }).uncheck();
    await idle(page);
    assert.equal(await page.locator('[data-focus-filter]').count(), 0, 'no filter card before the person answers');
    await ask.getByRole('button', { name: 'Use these values' }).click();
    await page.locator('[data-focus-filter="main.s.orders"]').waitFor({ timeout: 15000 });
    await page.unrouteAll();
    await page.route('**/api/inspire/implement/describe-focus*', (route) => route.fulfill({ json: { filters: [], label: '', tables: ['main.s.orders'] } }));
    await page.getByRole('textbox', { name: 'Describe the rows to keep' }).fill('purple unicorns');
    await page.getByRole('button', { name: 'Find filters' }).click();
    await page.getByText(/found no column whose values match "purple unicorns"/).waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: 'set filters by hand' }).click();
    await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
  } finally { await ui.close(); }
});

test('G7 "Edit by hand" opens the by-hand card with the same filter filled in; switching cards keeps the Describe proposals', async () => {
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await describeWith(page, { filters: [COSTA], label: '', tables: ['main.s.orders'] });
    await page.locator('[data-focus-filter="main.s.orders"]').waitFor({ timeout: 15000 });
    await idle(page);
    // proposals survive a card switch (DescribeFocus unmounts)
    await page.locator('[data-option-card="all"]').click();
    await page.locator('[data-option-card="describe"]').click();
    await page.locator('[data-focus-filter="main.s.orders"]').waitFor({ timeout: 5000 });
    assert.equal(await page.getByRole('textbox', { name: 'Describe the rows to keep' }).inputValue(), 'only Costa');
    await idle(page);
    await page.getByRole('button', { name: 'Edit by hand' }).click();
    await page.locator('[data-option-card="hand"][aria-checked="true"]').waitFor({ timeout: 15000 });
    await page.getByRole('searchbox', { name: 'Search column names' }).waitFor({ timeout: 15000 });
    assert.match(await page.locator('[data-data-management]').innerText(), /brand_name[\s\S]*Costa/, 'the same filter is filled in');
    await idle(page);
    await page.getByRole('button', { name: 'Start run' }).click(); // sync results#21 fe2afb762
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => made.launches.length === 1, 'sent');
    assert.deepEqual(JSON.parse(made.launches[0].params['17_table_scope'])['main.s.orders'].rows, [{ column: 'brand_name', op: '=', values: ['Costa'] }]);
  } finally { await ui.close(); }
});
