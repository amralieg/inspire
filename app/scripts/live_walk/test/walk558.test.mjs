// REQ-558: the walker must not call the shipped "assumed one year" notice a refusal (live run 179079248766973 failed on exactly that).
import test from 'node:test'; import assert from 'node:assert/strict';
import { isRefusal } from '../walk558.mjs';
test('the assumed-one-year notice is not a refusal', () => {
  assert.equal(isRefusal('This table has no date column, so go/inspire assumed its records cover one year. Treat the value as an estimate.'), false);
});
test('a real refusal is still caught', () => {
  assert.equal(isRefusal('go/inspire cannot work out a value per year: no date column.'), true);
  assert.equal(isRefusal('This table needs a date column.'), true);
});
test('an "assuming one year" wording is not a refusal either', () => {
  assert.equal(isRefusal('No date column found, assuming one year.'), false);
});
test('the Data page info line "no date column found" is not a refusal (live run 1094238890086210 style false positive)', () => {
  assert.equal(isRefusal('40 franchise exposures, no date column found / Recommended / All data'), false);
});
