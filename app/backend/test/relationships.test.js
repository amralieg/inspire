// REQ-362: the relationships between the tables a Launch picks. Declared keys come from information_schema, then name matches
// across the picked tables. Pure logic here; the route is checked through the mock app below.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../lib/relationships');
const { makeApp, listen } = require('./support/implementApp');

const ORDERS = 'main.s.orders';
const CUSTOMERS = 'main.s.customers';
const ITEMS = 'main.s.items';

test('a singular table name ends in the key the other table uses: customers -> customer, categories -> category, addresses -> address', () => {
  assert.equal(R.singularOf('customers'), 'customer');
  assert.equal(R.singularOf('categories'), 'category');
  assert.equal(R.singularOf('addresses'), 'address');
  assert.equal(R.singularOf('status'), 'status', 'a word that ends in -us keeps its s');
});

const col = (table, column_name) => ({ table, column_name });
const key = (table, column_name) => ({ table, column_name });

test('orders.customer_id is matched to customers.customer_id by name, with the matching column name as the source', () => {
  const got = R.relationshipsOfTable(ORDERS, {
    columns: [col(ORDERS, 'order_id'), col(ORDERS, 'customer_id'), col(CUSTOMERS, 'customer_id'), col(CUSTOMERS, 'name')],
  });
  assert.deepEqual(got.suggestions, [{ from: { table: ORDERS, column: 'customer_id' }, to: { table: CUSTOMERS, column: 'customer_id' }, source: 'matching column name' }]);
});

test('a name match falls back to the id column of the other table when it has no column of the same name', () => {
  const got = R.relationshipsOfTable(ORDERS, { columns: [col(ORDERS, 'customer_id'), col(CUSTOMERS, 'id'), col(CUSTOMERS, 'name')] });
  assert.deepEqual(got.suggestions.map((s) => s.to), [{ table: CUSTOMERS, column: 'id' }]);
});

test('a declared key is listed once, with the declared key as its source, and is not repeated as a name match', () => {
  const declared = [{ column_name: 'customer_id', ref_catalog: 'main', ref_schema: 's', ref_table: 'customers', ref_column: 'customer_id' }];
  const got = R.relationshipsOfTable(ORDERS, { columns: [col(ORDERS, 'customer_id'), col(CUSTOMERS, 'customer_id')], declared });
  assert.deepEqual(got.suggestions, [{ from: { table: ORDERS, column: 'customer_id' }, to: { table: CUSTOMERS, column: 'customer_id' }, source: 'declared key' }]);
});

test('a declared key that points to a table outside the picked scope is not listed (it is not read by the run)', () => {
  const declared = [{ column_name: 'warehouse_id', ref_catalog: 'main', ref_schema: 's', ref_table: 'warehouses', ref_column: 'warehouse_id' }];
  const got = R.relationshipsOfTable(ORDERS, { columns: [col(ORDERS, 'warehouse_id'), col(CUSTOMERS, 'name')], declared });
  assert.deepEqual(got.suggestions, []);
});

test('a table that other picked tables declare a key into is listed from the child side, as a declared key', () => {
  const into = [{ child_catalog: 'main', child_schema: 's', child_table: 'orders', child_column: 'customer_id', ref_column: 'customer_id' }];
  const got = R.relationshipsOfTable(CUSTOMERS, { columns: [col(ORDERS, 'customer_id'), col(CUSTOMERS, 'customer_id')], into });
  assert.deepEqual(got.suggestions, [{ from: { table: ORDERS, column: 'customer_id' }, to: { table: CUSTOMERS, column: 'customer_id' }, source: 'declared key' }]);
});

test('must not match: a shared _id that is a key on neither side, and columns with unrelated names', () => {
  const got = R.relationshipsOfTable(ORDERS, {
    columns: [col(ORDERS, 'region_id'), col(ORDERS, 'status'), col(ITEMS, 'region_id'), col(ITEMS, 'sku')],
  });
  assert.deepEqual(got.suggestions, [], 'no table is named region, and neither region_id is a key, so there is no relationship');
});

test('a shared key column is matched when this table declares it as its primary key', () => {
  const got = R.relationshipsOfTable(ORDERS, {
    columns: [col(ORDERS, 'order_id'), col(ITEMS, 'order_id'), col(ITEMS, 'sku')], keys: [key(ORDERS, 'order_id')],
  });
  assert.deepEqual(got.suggestions, [{ from: { table: ITEMS, column: 'order_id' }, to: { table: ORDERS, column: 'order_id' }, source: 'matching column name' }]);
});

test('only the relationships of the one table are returned, and its primary keys are its own', () => {
  const got = R.relationshipsOfTable(ORDERS, {
    columns: [col(ORDERS, 'customer_id'), col(CUSTOMERS, 'customer_id'), col(ITEMS, 'order_id'), col(ORDERS, 'order_id')],
    keys: [key(ORDERS, 'order_id'), key(CUSTOMERS, 'customer_id')],
  });
  assert.deepEqual(got.tables[ORDERS].primary_keys, ['order_id']);
  assert.deepEqual(got.tables[CUSTOMERS].primary_keys, ['customer_id'], 'every picked table carries its own primary key');
  assert.ok(got.suggestions.every((s) => s.from.table === ORDERS || s.to.table === ORDERS), 'nothing that does not involve orders');
});

test('a picked scope is trimmed of backticks and duplicates, refuses a bad name, and has no table-count cap', () => {
  assert.deepEqual(R.pickedTablesOf(['`main`.`s`.`orders`', 'main.s.orders', 'main.s.customers']), ['main.s.orders', 'main.s.customers']);
  assert.throws(() => R.pickedTablesOf(['orders']), /is not a catalog\.schema\.table name/);
  assert.throws(() => R.pickedTablesOf('main.s.orders'), /must be a list/);
  const many = Array.from({ length: 550 }, (_, i) => `main.s.t${i}`);
  assert.equal(R.pickedTablesOf(many).length, 550, 'a whole-catalog pick is not refused');
  assert.equal(R.pickedTableOf(' `main`.`s`.`orders` '), 'main.s.orders');
  assert.throws(() => R.pickedTableOf(''), /is not a catalog\.schema\.table name/);
});

test('the declared keys statements read the foreign keys of one table, out and in, with the person token, through information_schema', () => {
  const st = R.declaredKeysStatement(ORDERS);
  assert.match(st.sql, /`main`\.information_schema\.key_column_usage/);
  assert.match(st.sql, /information_schema\.constraint_column_usage/);
  assert.match(st.sql, /tc\.constraint_type = 'FOREIGN KEY'/);
  assert.deepEqual(st.parameters.map((p) => [p.name, p.value]), [['s', 's'], ['t', 'orders']]);
  const into = R.declaredIntoStatement(ORDERS);
  assert.match(into.sql, /ccu\.table_name = lower\(:t\)/, 'the parent side is matched on the referenced table');
});

test('the scope statement is one information_schema.columns query per catalog, with one parameter per distinct schema', () => {
  const st = R.scopeColumnsStatement('main', [ORDERS, CUSTOMERS]);
  assert.equal((st.sql.match(/information_schema\.columns/g) || []).length, 1);
  assert.equal(st.parameters.length, new Set([ORDERS, CUSTOMERS].map((n) => n.split('.')[1])).size);
  assert.doesNotMatch(st.sql, /orders|customers/, 'table names are not written into the SQL');
});

test('a child column names the target primary key when the target has no column of that name (the primary-key fallback, REQ-370)', () => {
  const got = R.relationshipsOfTable(ORDERS, {
    columns: [col(ORDERS, 'customer_id'), col(CUSTOMERS, 'customer_no'), col(CUSTOMERS, 'name')],
    keys: [key(CUSTOMERS, 'customer_no')],
  });
  assert.deepEqual(got.suggestions, [{ from: { table: ORDERS, column: 'customer_id' }, to: { table: CUSTOMERS, column: 'customer_no' }, source: 'matching column name' }]);
});

test('a shared primary-key name is matched from the child side and from the key side: the same pair either way', () => {
  const childSide = R.relationshipsOfTable(ORDERS, {
    columns: [col(ORDERS, 'customer_no'), col(CUSTOMERS, 'customer_no')], keys: [key(CUSTOMERS, 'customer_no')],
  });
  const keySide = R.relationshipsOfTable(CUSTOMERS, {
    columns: [col(ORDERS, 'customer_no'), col(CUSTOMERS, 'customer_no')], keys: [key(CUSTOMERS, 'customer_no')],
  });
  const pair = [{ from: { table: ORDERS, column: 'customer_no' }, to: { table: CUSTOMERS, column: 'customer_no' }, source: 'matching column name' }];
  assert.deepEqual(childSide.suggestions, pair, 'picked from the child table');
  assert.deepEqual(keySide.suggestions, pair, 'picked from the key table: the same link');
});

test('a key column that the picked table has but the other table does not is not matched', () => {
  const got = R.relationshipsOfTable(CUSTOMERS, { columns: [col(CUSTOMERS, 'customer_no'), col(ORDERS, 'order_id')], keys: [key(CUSTOMERS, 'customer_no')] });
  assert.deepEqual(got.suggestions, []);
});

test('an answer above the 2 MB cap keeps the picked table first, and says how many tables have their columns sent', () => {
  const wide = 'c'.repeat(90);
  const tables = Array.from({ length: 550 }, (_, i) => `main.s.t${i}`);
  const columns = tables.flatMap((t) => Array.from({ length: 60 }, (_, c) => col(t, `${wide}${c}`)));
  const got = R.relationshipsOfTable('main.s.t7', { columns, keys: [], declared: [], into: [] });
  assert.ok(Buffer.byteLength(JSON.stringify(got)) <= R.PAYLOAD_LIMIT_BYTES, 'the answer is under the cap');
  assert.ok(got.tables['main.s.t7'], 'the picked table is kept');
  assert.ok(got.columns_total === 550 && got.columns_shown < 550, 'some tables are left out');
  assert.match(got.columns_note, /Columns are sent for \d+ of 550 tables/);
});

test('an answer under the cap carries no note', () => {
  const got = R.relationshipsOfTable(ORDERS, { columns: [col(ORDERS, 'a'), col(CUSTOMERS, 'b')], keys: [] });
  assert.equal(got.columns_note, undefined);
});

test('two tables that both key on a generic name (id) are not linked by that name alone (REQ-370)', () => {
  const got = R.relationshipsOfTable(ORDERS, {
    columns: [col(ORDERS, 'id'), col(CUSTOMERS, 'id')], keys: [key(ORDERS, 'id'), key(CUSTOMERS, 'id')],
  });
  assert.deepEqual(got.suggestions, [], 'id on both sides is not a relationship');
});

test('a generic key name is not matched across tables, whatever its case (code, Key, UUID)', () => {
  for (const name of ['code', 'Key', 'UUID', 'name', 'row_id']) {
    const got = R.relationshipsOfTable(ORDERS, {
      columns: [col(ORDERS, name), col(CUSTOMERS, name)], keys: [key(ORDERS, name), key(CUSTOMERS, name)],
    });
    assert.deepEqual(got.suggestions, [], `${name} on both sides is not a relationship`);
  }
});

test('a specific key name on both tables (customer_no) is suggested', () => {
  const got = R.relationshipsOfTable(ORDERS, {
    columns: [col(ORDERS, 'customer_no'), col(CUSTOMERS, 'customer_no')], keys: [key(CUSTOMERS, 'customer_no')],
  });
  assert.deepEqual(got.suggestions, [{ from: { table: ORDERS, column: 'customer_no' }, to: { table: CUSTOMERS, column: 'customer_no' }, source: 'matching column name' }]);
});

test('REQ-584 U9: <entity>ID columns and prefixed table names match with no declared keys (samples.bakehouse shape)', () => {
  const C = 'samples.bakehouse.sales_customers', F = 'samples.bakehouse.sales_franchises', T = 'samples.bakehouse.sales_transactions';
  const got = R.relationshipsAcross({ columns: [col(C, 'customerID'), col(C, 'first_name'), col(F, 'franchiseID'), col(F, 'name'),
    col(T, 'transactionID'), col(T, 'customerID'), col(T, 'franchiseID')] });
  assert.deepEqual(got.suggestions.map((s) => `${s.from.table}.${s.from.column}>${s.to.table}.${s.to.column}`), [
    `${T}.customerID>${C}.customerID`, `${T}.franchiseID>${F}.franchiseID`]);
});

test('RC11K5-K00-02: 30 fact tables sharing customer_id link only to their one owner, customers (a star schema)', () => {
  const facts = Array.from({ length: 30 }, (_, i) => `main.s.fact${i}`);
  const C = 'main.s.customers';
  const got = R.relationshipsAcross({ columns: [...facts.map((t) => col(t, 'customer_id')), col(C, 'customer_id')], keys: [key(C, 'customer_id')] });
  assert.equal(got.suggestions.length, 30);
  assert.ok(got.suggestions.every((s) => s.to.table === C), 'every link points at the owner');
});

test('RC11K5-K00-02: 40 tables sharing tenant_no with no single owner make no name match (the 64k case)', () => {
  const tables = Array.from({ length: 40 }, (_, i) => `main.s.t${i}`);
  const got = R.relationshipsAcross({ columns: tables.map((t) => col(t, 'tenant_no')), keys: tables.map((t) => key(t, 'tenant_no')) });
  assert.deepEqual(got.suggestions, []);
  assert.deepEqual(R.relationshipsAcross({ columns: tables.map((t) => col(t, 'tenant_no')) }).suggestions, []);
});

test('REQ-791: relationshipsAcross on a small scope keeps its exact suggestions and order', () => {
  const T = ['main.s.orders', 'main.s.customers', 'main.s.order_items', 'main.t.products', 'main.t.customer_notes'];
  const columns = [col(T[0], 'order_id'), col(T[0], 'customer_id'), col(T[0], 'Product_ID'), col(T[1], 'customer_id'), col(T[1], 'name'),
    col(T[2], 'order_id'), col(T[2], 'product_id'), col(T[2], 'id'), col(T[3], 'id'), col(T[3], 'sku'), col(T[4], 'customer_id'), col(T[4], 'sku')];
  const keys = [key(T[0], 'order_id'), key(T[1], 'customer_id'), key(T[3], 'id')];
  const m = 'matching column name';
  assert.deepEqual(R.relationshipsAcross({ columns, keys, labels: { [T[4]]: { label: 'reference' } } }).suggestions, [
    { from: { table: T[2], column: 'order_id' }, to: { table: T[0], column: 'order_id' }, source: m },
    { from: { table: T[2], column: 'product_id' }, to: { table: T[3], column: 'id' }, source: m },
    { from: { table: T[0], column: 'customer_id' }, to: { table: T[1], column: 'customer_id' }, source: m },
    { from: { table: T[0], column: 'Product_ID' }, to: { table: T[3], column: 'id' }, source: m },
  ]);
});

test('REQ-791: relationshipsAcross over 6,000 tables in 40 schemas returns in under 2 s (no all-pairs scan)', () => {
  const N = 6000;
  const name = (i) => `main.s${i % 40}.t${i}`;
  const columns = [];
  const keys = [];
  for (let i = 0; i < N; i++) {
    const t = name(i);
    columns.push(col(t, `t${i}_id`), col(t, 'name'), col(t, 'created_at'), col(t, 'updated_at'), col(t, `t${(i * 7 + 1) % N}_id`), col(t, `attr${i % 13}`));
    if (i % 3 === 0) keys.push(key(t, `t${i}_id`));
  }
  const start = Date.now();
  const got = R.relationshipsAcross({ columns, keys });
  const ms = Date.now() - start;
  assert.ok(got.suggestions.length > N / 2, `expected links, got ${got.suggestions.length}`);
  assert.ok(ms < 2000, `took ${ms} ms`);
});

test('unt50 REQ-362: a column name is matched whatever its case, and a table is never suggested a link to itself', () => {
  const got = R.relationshipsOfTable(ORDERS, { columns: [col(ORDERS, 'Customer_ID'), col(CUSTOMERS, 'customer_id')] });
  assert.deepEqual(got.suggestions.map((s) => [s.from.column, s.to.table, s.to.column]), [['Customer_ID', CUSTOMERS, 'customer_id']], 'Customer_ID meets customer_id');
  const self = R.relationshipsOfTable(ORDERS, { columns: [col(ORDERS, 'parent_order_id'), col(ORDERS, 'order_id'), col(ORDERS, 'customer_id')] });
  assert.deepEqual(self.suggestions, [], 'a table with no other picked table has no name match, not even with itself');
});
