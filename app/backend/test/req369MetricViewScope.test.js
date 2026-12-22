const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../lib/relationships');

test('REQ-369: the relationship scope read leaves metric views out, so a metric view is never offered a join', () => {
  const st = R.scopeColumnsStatement('main', ['main.s.orders']);
  assert.match(st.sql, /NOT EXISTS \(SELECT 1 FROM `main`\.information_schema\.tables mv WHERE .*mv\.table_type IN \('METRIC_VIEW', 'METRIC VIEW'\)\)/);
  assert.match(st.sql, /information_schema\.columns ic /);
  assert.doesNotMatch(st.sql, /orders/, 'table names stay out of the SQL (must-keep)');
});
