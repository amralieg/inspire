// Local check on the walkvaln9 Data-step text (results.json dataText + scope box in shots/VALNODATA_desktop_1_data.png).
import test from 'node:test';
import assert from 'node:assert/strict';
import { recordsCounted, recordsCountedOld } from './valnodata_count.mjs';

const dialog = 'Calculating Value at Stake for Recover Returned Line Revenue Records counted 0 records a year Edit Your adjustments ? step 0 Value / year ? step 0 Over 3 years ? step 0 1 Data 2 Kinds';
const scope = '7,500,000 open orders, 1 Jan 1992 to 2 Aug 1998, dated by o orderdate\nDate used to place each record in time: o orderdate';

test('old logic flags the walkvaln9 Data step EMPTY (count 0)', () => {
  assert.equal(recordsCountedOld(dialog, scope), 0);
});
test('new logic takes the scope box count', () => {
  assert.equal(recordsCounted(dialog, scope), 7500000);
});
test('chip 0 with no scope box is unknown, not empty', () => {
  assert.equal(recordsCounted(dialog, ''), null);
});
test('a scope box that says 0 records is still empty', () => {
  assert.equal(recordsCounted(dialog, '0 open orders, no dates'), 0);
});
test('chip count used when scope box is absent and chip is non-zero', () => {
  assert.equal(recordsCounted('Records counted 1,234 records a year', ''), 1234);
});
