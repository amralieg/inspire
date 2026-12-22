const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTableScopeText } = require('../lib/inspireJobParams');

const real = path.join(__dirname, '..', 'lib', 'dataFilters.js');
const planted = path.join(__dirname, '..', 'lib', 'dataFilters.c140b18_planted.js');
test.after(() => fs.rmSync(planted, { force: true }));

const scopes = parseTableScopeText(JSON.stringify({
  'main.s.stores': {
    columns: ['franchiseID', 'opened', 'size', 'tier', 'region'],
    rows: [
      { column: 'franchiseID', op: '>=', values: ['3000001'] },
      { column: 'opened', op: 'between', values: ['2026-01-01', '2026-06-30'] },
      { column: 'size', op: '<=', values: ['50'] },
      { column: 'tier', op: '>=', values: ['2'] },
      { column: 'region', op: 'in', values: ['north'] },
    ],
  },
})).scopes;
const uc = { primary_table: 'main.s.stores', tables_involved: '' };

const read = (mod) => Object.fromEntries(mod.dataFiltersOf(uc, scopes).map((f) => [f.column, f.text]));

test('D-RANGE: comparison and between row filters are listed with their bounds next to the categorical pick', () => {
  assert.deepEqual(read(require(real)), {
    franchiseID: '≥ 3000001',
    opened: 'from 2026-01-01 to 2026-06-30',
    size: '\u2264 50',
    tier: '\u2265 2',
    region: 'north',
  });
});

test('D-RANGE must-fail: a copy of the reader that lists only categorical picks drops the bounds and is caught', () => {
  const src = fs.readFileSync(real, 'utf8');
  const from = 'DATA_FILTER_EXCEPTS.includes(op) || DATA_FILTER_RANGES.includes(op)';
  assert.ok(src.includes(from), 'the planted edit targets a line that exists in the real module');
  fs.writeFileSync(planted, src.replace(from, 'DATA_FILTER_EXCEPTS.includes(op)'));
  const got = read(require(planted));
  assert.deepEqual(Object.keys(got), ['region']);
  assert.notDeepEqual(got, read(require(real)));
});
