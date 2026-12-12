// REQ-255: a forecast's data minimum counts periods (distinct dates of its event column), the count the build's check makes.
// Fail before: the readiness probe counted raw rows only, so 3,333 rows of 17 days passed a 60-period minimum.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

test('a forecast technique maps to family E and its minimum is 60 periods', () => {
  assert.equal(I.analysisFamilyOf('Forecasting'), 'E');
  assert.equal(I.analysisMinimumRows('Forecasting'), 60);
  assert.equal(I.analysisFamilyOf('Classification'), 'A');
  assert.equal(I.analysisFamilyOf('no such technique'), '');
});

test('the readiness statement counts distinct dates of the period column only when one is given', () => {
  const withPeriods = I.readinessStatement('main.s.sales', { columns: ['qty'], window: { column: 'sold_at' }, periodColumn: 'sold_at' });
  assert.match(withPeriods.sql, /COUNT\(DISTINCT CAST\(`sold_at` AS DATE\)\) AS period_count/);
  const rowsOnly = I.readinessStatement('main.s.sales', { columns: ['qty'], window: { column: 'sold_at' } });
  assert.doesNotMatch(rowsOnly.sql, /period_count/, 'a kind that counts rows keeps the row-only statement');
});

test('the readiness row carries period_count when the statement counted it', () => {
  assert.equal(I.readinessFromRow({ row_count: 3333, period_count: 17 }, []).period_count, 17);
  assert.equal(I.readinessFromRow({ row_count: 3333 }, []).period_count, undefined);
});

// D-AMR-04 (C47-WALK-B1): the data holds less history than the use case needs, so the readiness names both and Build is blocked.
// Fail before: the readiness statement never read the span of the time column and historyShortfall did not exist.
test('the readiness statement reads the first and last day of the time column when the use case names the history it needs', () => {
  const withSpan = I.readinessStatement('main.s.sales', { window: { column: 'sold_at' }, historyColumn: 'sold_at' });
  assert.match(withSpan.sql, /MIN\(CAST\(`sold_at` AS DATE\)\) AS history_first, MAX\(CAST\(`sold_at` AS DATE\)\) AS history_last/);
  assert.doesNotMatch(I.readinessStatement('main.s.sales', { window: { column: 'sold_at' } }).sql, /history_first/);
  const counted = I.readinessFromRow({ row_count: 9, history_first: '2026-05-01', history_last: '2026-05-17' }, []);
  assert.deepEqual([counted.history_first, counted.history_last], ['2026-05-01', '2026-05-17']);
});

test('REQ-C47-002: a one-month source against a six-month need is blocked with one sentence naming both; enough history, no need or no span is not', () => {
  const month = { history_first: '2026-05-01', history_last: '2026-05-31' };
  assert.equal(I.historyShortfall(month, { periods: 6, grain: 'month' }),
    'This use case needs 6 months of history, the data has 31 days. Build is blocked. To go on, use a source with more history.');
  assert.match(I.historyShortfall({ history_first: '2026-05-01', history_last: '2026-05-17' }, { periods: 6, grain: 'month' }), /needs 6 months of history, the data has 17 days/);
  assert.equal(I.historyShortfall({ history_first: '2026-01-01', history_last: '2026-07-01' }, { periods: 6, grain: 'month' }), '');
  assert.equal(I.historyShortfall(month, undefined), '');
  assert.equal(I.historyShortfall({}, { periods: 6, grain: 'month' }), '');
  assert.equal(I.historyShortfall(month, { periods: 6, grain: 'fortnight' }), '');
});

test('quarter and year needs, the grains the agent emits as period_grain, are measured too', () => {
  assert.match(I.historyShortfall({ history_first: '2026-01-01', history_last: '2026-03-31' }, { periods: 4, grain: 'quarter' }), /needs 4 quarters of history, the data has 90 days/);
  assert.equal(I.historyShortfall({ history_first: '2020-01-01', history_last: '2026-03-31' }, { periods: 2, grain: 'year' }), '');
});

test('REQ-255: a period count of 0 or sent as text is kept as a number, so a build below the minimum is judged on it, not on raw rows', () => {
  assert.equal(I.readinessFromRow({ row_count: 3333, period_count: 0 }, []).period_count, 0);
  assert.strictEqual(I.readinessFromRow({ row_count: 3333, period_count: '17' }, []).period_count, 17);
  assert.doesNotMatch(I.readinessStatement('main.s.sales', { columns: ['qty'], window: { column: 'sold_at' }, periodColumn: '  ' }).sql, /period_count/);
});
