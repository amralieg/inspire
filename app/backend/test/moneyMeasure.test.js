const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const GP = require('../lib/groupingProfile');
// The statement's SQL, read with an empty set of Data Filters (no scope) so the text stays the same as before the scopes.
const sqlOf = (build, ...args) => { const made = build(...args, {}); return made === null ? null : made.sql; };
const { moneyRuleProblems, moneyRuleClean } = require('../lib/moneyRule');

const ROUTES = fs.readFileSync(path.join(__dirname, '..', 'implementRoutes.js'), 'utf8');
const TABLE = 'main.sales.orders';

test('the equation becomes SQL with every column quoted and the operators kept in their order', () => {
  const sql = sqlOf(GP.moneyValueSampleSql, TABLE, { method: 'equation', expression: 'quantity * unit_price - discount', currency_column: 'currency' });
  assert.match(sql, /CAST\(\(\(`quantity` \* `unit_price`\) - `discount`\) AS DOUBLE\) AS stake/);
  assert.match(sql, /`currency` AS currency FROM `main`\.`sales`\.`orders`/);
  assert.match(sql, /LIMIT 3$/, 'the preview is three rows');
});

test('a fixed amount is a literal and its currency is a checked code, so no text reaches the SQL', () => {
  assert.match(sqlOf(GP.moneyValueSampleSql, TABLE, { method: 'fixed', amount: 120, currency: 'USD' }), /CAST\(120 AS DOUBLE\) AS stake, 'USD' AS currency/);
  assert.equal(sqlOf(GP.moneyValueSampleSql, TABLE, { method: 'fixed', amount: 120, currency: "USD' OR 1=1" }), null);
});

test('an equation with an operator outside the grammar builds no SQL at all', () => {
  assert.equal(sqlOf(GP.moneyValueSampleSql, TABLE, { method: 'equation', expression: 'quantity ^ 2', currency: 'USD' }), null);
  assert.equal(sqlOf(GP.moneyValueSampleSql, TABLE, { method: 'equation', expression: 'quantity; DROP TABLE x', currency: 'USD' }), null);
});

test('a column value reads that column, and a table name that is not a plain name builds nothing', () => {
  assert.match(sqlOf(GP.moneyValueSampleSql, TABLE, { method: 'column', column: 'amount', currency: 'AED' }), /CAST\(`amount` AS DOUBLE\) AS stake/);
  assert.equal(sqlOf(GP.moneyValueSampleSql, 'main.sales.orders; drop', { method: 'column', column: 'amount', currency: 'AED' }), null);
  assert.equal(sqlOf(GP.moneyValueSampleSql, TABLE, { method: 'column', column: 'amount; x', currency: 'AED' }), null);
});

test('the currency spread lists each currency of the table once, most rows first', () => {
  const sql = sqlOf(GP.currencySpreadSql, TABLE, 'currency');
  assert.match(sql, /SELECT `currency` AS currency, COUNT\(\*\) AS records FROM `main`\.`sales`\.`orders`/);
  assert.match(sql, /GROUP BY `currency` ORDER BY records DESC$/, 'no cap: a currency beyond 50 is never dropped');
  assert.doesNotMatch(sql, /LIMIT/);
  assert.equal(sqlOf(GP.currencySpreadSql, 'bad name!', 'currency'), null);
});

test('a value saved in a money rule is kept by the backend cleaner, and a bad one is refused before it is saved', () => {
  const rule = { currency: 'per_currency', value: { method: 'equation', expression: 'qty * price', currency_column: 'currency' } };
  assert.deepEqual(moneyRuleProblems(rule), []);
  assert.deepEqual(moneyRuleClean(rule).value, { method: 'equation', expression: 'qty * price', currency_column: 'currency' });
  assert.notEqual(moneyRuleProblems({ currency: 'per_currency', value: { method: 'equation', expression: 'qty ^ 2', currency: 'USD' } }).length, 0);
});

test('the cost of each lost opportunity is a fixed amount over the statuses that mean lost: the same rule, kept as it is', () => {
  const rule = { currency: 'per_currency', statuses: ['lost'], status_column: 'stage', value: { method: 'fixed', amount: 120, currency: 'USD' } };
  assert.deepEqual(moneyRuleProblems(rule), []);
  assert.deepEqual(moneyRuleClean(rule), rule);
  assert.notEqual(moneyRuleProblems({ ...rule, statuses: ['lost'], status_column: undefined }).length, 0, 'statuses need the column that holds them');
});

test('the money preview and currency routes check a person’s sign-in and read only', () => {
  for (const route of ["app.post('/api/money/currency-rates', requireToken", "app.post('/api/money/value-preview', requireToken"]) {
    assert.ok(ROUTES.includes(route), `${route} is registered behind the person's sign-in`);
  }
  assert.match(ROUTES, /FX\.currencyRates\(\{ base, codes: currencies\.map/);
});

test('REQ-102 the MVP money total is measured by the chosen method: fixed amount, equation over columns, data column, or the one a vibe sentence resolved to', () => {
  const yearly = (value) => sqlOf(GP.moneyYearlySampleSql, TABLE, value, 'ordered_at');
  const fixed = yearly({ method: 'fixed', amount: 75, currency: 'USD' });
  const equation = yearly({ method: 'equation', expression: 'quantity * unit_price - discount', currency: 'USD' });
  const column = yearly({ method: 'column', column: 'order_total', currency_column: 'currency' });
  assert.match(fixed, /WITH base AS \(SELECT CAST\(75 AS DOUBLE\) AS amt, 'USD' AS currency/);
  assert.match(equation, /CAST\(\(\(`quantity` \* `unit_price`\) - `discount`\) AS DOUBLE\) AS amt/);
  assert.match(column, /CAST\(`order_total` AS DOUBLE\) AS amt, `currency` AS currency/);
  assert.equal(new Set([fixed, equation, column]).size, 3, 'each choice gives its own total');
  assert.equal(yearly({ method: 'vibe', text: 'what each order is worth' }), null, 'a sentence is not measured until it has become one of the three');
});

test('REQ-102 a vibe sentence resolves through the model reply to a method and the MVP money total is then measured by it', () => {
  const { describeMessages, parseDescription } = require('../lib/moneyDescribe');
  const columns = ['quantity', 'unit_price', 'discount', 'order_total', 'currency'];
  const resolve = (text, content) => {
    assert.match(describeMessages({ text, columns, currencyColumn: 'currency' })[1].content, new RegExp(`Description: ${text}`));
    return parseDescription({ choices: [{ message: { content } }] }, columns);
  };
  const viaEquation = resolve('units times price less the discount', '{"explanation":"x","value":{"method":"equation","expression":"quantity * unit_price - discount","currency_column":"currency"}}');
  const viaFixed = resolve('every order is worth 75 dollars', '{"value":{"method":"fixed","amount":75,"currency":"USD"}}');
  assert.deepEqual(viaEquation.problems, []);
  assert.equal(viaEquation.value.method, 'equation');
  assert.equal(viaFixed.value.method, 'fixed');
  const yearly = (value) => sqlOf(GP.moneyYearlySampleSql, TABLE, value, 'ordered_at');
  const eqSql = yearly(viaEquation.value);
  const fixedSql = yearly(viaFixed.value);
  assert.match(eqSql, /CAST\(\(\(`quantity` \* `unit_price`\) - `discount`\) AS DOUBLE\) AS amt, `currency` AS currency/);
  assert.match(fixedSql, /CAST\(75 AS DOUBLE\) AS amt, 'USD' AS currency/);
  assert.notEqual(eqSql, fixedSql, 'each sentence gives its own total');
  assert.equal(resolve('whatever', '{"value":{"method":"equation","expression":"quantity * shipping_fee","currency":"USD"}}').value, null);
});
