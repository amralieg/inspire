import test from 'node:test';
import assert from 'node:assert/strict';
import { compareMoney, parseMoney, moneySql, dataEndSql, moneyFigure } from '../moneyParity.mjs';
test('two currencies each match', () => assert.ok(compareMoney('USD 1.2M · EUR 340K', [{ currency: 'USD', value: 1203000 }, { currency: 'EUR', value: 340100 }]).ok));
test('one total across two currencies fails', () => assert.ok(!compareMoney('USD 1.54M', [{ currency: 'USD', value: 1200000 }, { currency: 'EUR', value: 340000 }]).ok));
test('an unlabelled figure with several currencies is mixed', () => assert.match(compareMoney('1.54M', [{ currency: 'USD', value: 1.2e6 }, { currency: 'EUR', value: 3.4e5 }]).problems.join(), /mixed/));
test('a differing figure fails', () => assert.ok(!compareMoney('USD 1.5M', [{ currency: 'USD', value: 1.2e6 }]).ok));
test('one currency, symbol text, exact', () => assert.ok(compareMoney('$1,234.50', [{ currency: 'USD', value: 1234.5 }]).ok));
test('parse keeps order of amounts', () => assert.deepEqual(parseMoney('EUR 2K USD 3M').map((x) => x.currency), ['EUR', 'USD']));
test('sql: closed periods only, undated excluded, split by currency', () => { const q = moneySql({ table: 'c.s.t', amount: 'amt', currency: 'cur', date: 'd' }); assert.match(q, /`d` IS NOT NULL/); assert.match(q, /< date_trunc\('month', current_date\(\)\)/); assert.match(q, /GROUP BY `cur`/); });
test('sql: a table with no currency column sums into one unlabelled total', () => {
  const q = moneySql({ table: 'c.s.t', amount: 'amt', date: 'd' });
  assert.match(q, /^SELECT '' AS currency, SUM\(`amt`\) AS value/);
  assert.doesNotMatch(q, /GROUP BY/);
});
test('REQ-067: the window counts back from the data end, not from the wall clock, when the data ends long before today', () => {
  const q = moneySql({ table: 'c.s.t', amount: 'amt', currency: 'cur', date: 'd', months: 1, anchor: '2025-12-17' });
  assert.match(q, /add_months\(date_trunc\('month', LEAST\(current_date\(\), DATE '2025-12-17'\)\), -1\)/);
  assert.match(q, /`d` IS NOT NULL/);
});
test('REQ-067: the figure is read with the data end found by the same date read as the App', async () => {
  const seen = [];
  const rows = await moneyFigure(async (sql) => { seen.push(sql); return seen.length === 1 ? [['2025-12-17']] : [['USD', '5']]; }, { table: 'c.s.t', amount: 'amt', currency: 'cur', date: 'd' });
  assert.match(seen[0], /MAX\(COALESCE\(TRY_CAST\(`d` AS DATE\)/);
  assert.match(seen[1], /DATE '2025-12-17'/);
  assert.deepEqual(rows, [{ currency: 'USD', value: 5 }]);
});
