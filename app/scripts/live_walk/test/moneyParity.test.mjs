import test from 'node:test';
import assert from 'node:assert/strict';
import { compareMoney, parseMoney, moneySql, dataEndSql, moneyFigure, kpiSpec, kpiSql, kpiFigure } from '../moneyParity.mjs';
test('two currencies each match', () => assert.ok(compareMoney('USD 1.2M · EUR 340K', [{ currency: 'USD', value: 1203000 }, { currency: 'EUR', value: 340100 }]).ok));
test('one total across two currencies fails', () => assert.ok(!compareMoney('USD 1.54M', [{ currency: 'USD', value: 1200000 }, { currency: 'EUR', value: 340000 }]).ok));
test('an unlabelled figure with several currencies is mixed', () => assert.match(compareMoney('1.54M', [{ currency: 'USD', value: 1.2e6 }, { currency: 'EUR', value: 3.4e5 }]).problems.join(), /mixed/));
test('a differing figure fails', () => assert.ok(!compareMoney('USD 1.5M', [{ currency: 'USD', value: 1.2e6 }]).ok));
test('a compact figure matches within half a unit of its last shown digit', () => { assert.ok(compareMoney('1.4M', [{ currency: '', value: 1373700 }]).ok); assert.ok(compareMoney('$1.4M', [{ currency: 'USD', value: 1373700 }]).ok); assert.ok(!compareMoney('1.4M', [{ currency: '', value: 1300000 }]).ok); assert.ok(compareMoney('1.4M', [{ currency: '', value: 1449999 }]).ok); });
test('a compact figure two units off still fails', () => assert.ok(!compareMoney('1.5M', [{ currency: '', value: 1373700 }]).ok));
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
const SPEC = { id: 'p1', datasets: [{ name: 'records', sql: 'SELECT as_of_date, tier, value_at_stake FROM c.s.results' }],
  filters: [{ id: 'run_date', type: 'date_range', grain: 'month', default: 'all', columns: { records: 'as_of_date' } }, { id: 'tier', type: 'multi_select', columns: { records: 'tier' } }],
  default_range: { run_date: { low: '2025-01-01', high: '2025-12-17' } },
  kpis: [{ id: 'exposed', dataset: 'records', expression: 'SUM(value_at_stake)', format: 'number', label: 'Portfolio amount exposed' }] };
test('REQ-067: the walk reads the KPI from the pages of the source the App runs', async () => {
  const seen = [];
  const get = async (path) => { seen.push(path); if (path.startsWith('/api/2.0/apps')) return path.includes('page_token') ? { apps: [{ url: 'https://mvp-1.example.com', active_deployment: { source_code_path: '/W/app' } }] } : { apps: [{ url: 'https://other.example.com' }], next_page_token: 't' };
    if (path.startsWith('/api/2.0/workspace/list')) return { objects: [{ path: '/W/app/pages/p1.json' }] }; return SPEC; };
  const { page, kpi } = await kpiSpec(get, 'https://mvp-1.example.com/#/screen', 'PORTFOLIO AMOUNT  exposed');
  assert.equal(kpi.id, 'exposed'); assert.equal(page.id, 'p1');
  assert.match(seen[2], /path=%2FW%2Fapp%2Fpages/); assert.match(seen[3], /direct_download=true&path=%2FW%2Fapp%2Fpages%2Fp1.json/);
  await assert.rejects(kpiSpec(get, 'https://mvp-1.example.com', 'Revenue'), /no KPI labelled "Revenue"/);
});
test('REQ-067: the SQL is the KPI\'s own expression over its dataset at the page defaults, not a plain table sum', async () => {
  const q = kpiSql(SPEC, 'exposed');
  assert.match(q, /^SELECT 'now' AS period, SUM\(value_at_stake\) AS value FROM \(SELECT \* FROM \(SELECT as_of_date, tier, value_at_stake FROM c\.s\.results\) AS f WHERE `as_of_date` IS NULL OR /);
  assert.doesNotMatch(q, /:p\d/);
  const wk = kpiSql({ ...SPEC, filters: [{ ...SPEC.filters[0], default: '3m' }] }, 'exposed');
  assert.match(wk, /BETWEEN DATE '2025-\d\d-\d\d' AND DATE '2025-12-17'/);
  assert.deepEqual(await kpiFigure(async () => [['now', '464114.0']], SPEC, SPEC.kpis[0]), [{ currency: '', value: 464114 }]);
  assert.deepEqual(await kpiFigure(async () => [['now', 'USD', '5'], ['now', 'EUR', '7']], SPEC, SPEC.kpis[0]), [{ currency: 'USD', value: 5 }, { currency: 'EUR', value: 7 }]);
});

test('REQ-067: the walk opens the built App from the use case history before it looks for the Open App link', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../walkreq067.mjs', import.meta.url), 'utf8');
  assert.match(src, /resolveFromApp\(a, \[[^\]]*'mvp-url'[^\]]*\]\)/);
  assert.match(src, /let href = a\['mvp-url'\]/);
});
