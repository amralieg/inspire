import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAILURE_CAUSES } from '../src/failureCauses.js';
import { setFailureCauses, splitTechnical } from '../src/plainText.js';

setFailureCauses(FAILURE_CAUSES);

test('D-NAMES: the App failure copy keeps a fully qualified table name as written', () => {
  const { plain, details } = splitTechnical('PERMISSION_DENIED: User does not have SELECT on table main.sales.orders__rollup. Ask your data owner to run: GRANT SELECT ON TABLE main.sales.orders__rollup TO `x`');
  assert.match(plain, /main\.sales\.orders__rollup/, plain);
  assert.ok(details.some((d) => /main\.sales\.orders__rollup/.test(d)), JSON.stringify(details));
});
