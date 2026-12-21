// REQ-041: a refusal card is one plain sentence; email, GRANT and error codes sit only under Details. ALREADY-ON-DEV: the cases live in
// c133_req041_refusal_card.test.mjs; this row-named file runs the same code path on a neutral denial, plus a must-fail planted case.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAILURE_CAUSES } from '../src/failureCauses.js';
import { setFailureCauses, splitTechnical } from '../src/plainText.js';

setFailureCauses(FAILURE_CAUSES);

test('REQ-041: a denial worded with an owner email, GRANT and an error code reads plain; the raw text stays under Details', () => {
  const raw = 'PERMISSION_DENIED: no SELECT on cat.sch.tbl. Ask the owner owner@example.org to run: GRANT SELECT ON TABLE cat.sch.tbl TO `me`';
  const { plain, details } = splitTechnical(raw);
  assert.ok(!plain.includes('@') && !/GRANT|PERMISSION_DENIED/.test(plain), plain);
  assert.match(plain, /your data owner/i);
  assert.match(details.join(" "), /GRANT/);
});

test('REQ-041 must-keep: a plain sentence with nothing technical is left as written', () => {
  const { plain } = splitTechnical('The run finished.');
  assert.match(plain, /The run finished/);
});
