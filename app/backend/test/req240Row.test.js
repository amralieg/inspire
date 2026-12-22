// REQ-240 row guard: a blocked preview offers a replacement-table picker, and a replacement that is already a source is refused.
// Must-fail: stubs of the wizard module with each behaviour broken fail the check. Must-keep: the real module passes it.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const libUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'implementWizard.js')).href;
const missing = [{ table: 'main.s.pax', reason: 'not found', primary: true }];

function check(w) {
  assert.deepEqual(w.missingSourcePick(missing), { label: 'Choose a replacement table', step: 'data' });
  assert.equal(w.missingSourcePick([]), null);
  assert.match(w.duplicateSourceNotice(['main.s.orders', 'main.s.returns'], 'main.s.orders', 'main.s.orders', 'main.s.returns'), /already a source table/);
  assert.equal(w.duplicateSourceNotice(['main.s.orders'], 'main.s.orders', 'main.s.orders', 'main.s.orders_v2'), '');
}

test('REQ-240 must-fail: no picker offered for a missing table is caught', async () => {
  const real = await import(libUrl);
  assert.throws(() => check({ ...real, missingSourcePick: () => null }));
});

test('REQ-240 must-fail: a duplicate source pick that is allowed is caught', async () => {
  const real = await import(libUrl);
  assert.throws(() => check({ ...real, duplicateSourceNotice: () => '' }));
});

test('REQ-240 must-keep: the real module offers the picker and refuses a duplicate source', async () => {
  check(await import(libUrl));
});
