// REQ-1146: the dashboard probe binds every dataset :keyword parameter to its stored default before the statement API sees it, so no ":filter_N" is ever unbound (no browser needed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { boundSql } from '../../scripts/live_walk/walk634.mjs';

const range = { keyword: 'filter_0', complexType: 'RANGE' };
const multi = (kw, vals) => ({ keyword: kw, complexType: 'MULTI', defaultSelection: { values: { dataType: 'STRING', ...(vals ? { values: vals.map((value) => ({ value })) } : {}) } } });

test('REQ-1146 must-fail case: an unbound MULTI, dropped MULTI or missing RANGE never leaves a :keyword in the SQL', () => {
  const sql = boundSql({ parameters: [range, multi('filter_1', ["a'b"]), multi('filter_2')],
    queryLines: ['select 1 where (:filter_0 IS NULL OR :filter_0.min IS NULL) AND array_contains(:filter_1, 1) AND size(:filter_2) = 0'] });
  assert.doesNotMatch(sql, /:filter_/);
  assert.match(sql, /CAST\(array\('a''b'\) AS ARRAY<STRING>\)/);
  assert.match(sql, /CAST\(array\(\) AS ARRAY<STRING>\)/);
  assert.match(sql, /CAST\(NULL AS STRUCT<min: DATE, max: DATE>\)/);
  assert.match(sql, /CAST\(NULL AS DATE\) IS NULL/);
});

test('REQ-1146 must-keep case: a RANGE with both stored edges binds to those dates and a dataset with no parameters is unchanged', () => {
  const r = { keyword: 'filter_0', complexType: 'RANGE', defaultSelection: { range: { min: { value: '2026-01-01' }, max: { value: '2026-02-01' } } } };
  const sql = boundSql({ parameters: [r], queryLines: ['select :filter_0.min, :filter_0.max'] });
  assert.equal(sql, "select DATE'2026-01-01', DATE'2026-02-01'");
  assert.equal(boundSql({ query: 'select 1' }), 'select 1');
});
