// T-587-UI-05 (REQ-587 W5, REQ-584 U9): the links the backend proposes. Declared UC keys come first, then name matches; a link that rests
// only on id, code, status or type is never made. Written before the build; the builder may not edit this file.
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../lib/relationships');

const A = 'main.s.alpha';
const B = 'main.s.beta';
const col = (table, column_name) => ({ table, column_name });

test('T-587-UI-05: a shared status, type, code or id column that is a primary key makes no link', () => {
  for (const generic of ['status', 'type', 'code', 'id']) {
    const got = R.relationshipsAcross({
      columns: [col(A, generic), col(A, 'a_note'), col(B, generic), col(B, 'b_note')],
      keys: [{ table: A, column_name: generic }],
    });
    assert.deepEqual(got.suggestions, [], `a link only on ${generic} must not be made`);
  }
});

test('T-587-UI-05: a specific shared key (product_code) still links by name', () => {
  const got = R.relationshipsAcross({
    columns: [col(A, 'product_code'), col(B, 'product_code')],
    keys: [{ table: B, column_name: 'product_code' }],
  });
  assert.equal(got.suggestions.length, 1);
  assert.equal(got.suggestions[0].from.table, A);
});

test('T-587-UI-05: declared foreign keys are listed before name matches, whatever the table names', () => {
  const Z = 'main.s.zeta';
  const got = R.relationshipsAcross({
    columns: [col(A, 'beta_id'), col(B, 'beta_id'), col(Z, 'owner_ref'), col(A, 'owner_ref')],
    keys: [{ table: B, column_name: 'beta_id' }, { table: A, column_name: 'owner_ref' }],
    declared: [{ table: Z, column_name: 'owner_ref', ref_catalog: 'main', ref_schema: 's', ref_table: 'alpha', ref_column: 'owner_ref' }],
  });
  assert.ok(got.suggestions.length >= 2, 'one declared and one name match');
  assert.equal(got.suggestions[0].source, R.SOURCE_DECLARED, 'the declared key is first');
  const firstName = got.suggestions.findIndex((s) => s.source === R.SOURCE_NAME);
  assert.ok(got.suggestions.slice(firstName).every((s) => s.source === R.SOURCE_NAME), 'no declared key after a name match');
});

test('T-587-UI-05: a declared key on generic column names is still a link', () => {
  const got = R.relationshipsAcross({
    columns: [col(A, 'status'), col(B, 'status')],
    declared: [{ table: A, column_name: 'status', ref_catalog: 'main', ref_schema: 's', ref_table: 'beta', ref_column: 'status' }],
  });
  assert.equal(got.suggestions.length, 1);
  assert.equal(got.suggestions[0].source, R.SOURCE_DECLARED);
});
