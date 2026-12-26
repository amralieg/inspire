import test from 'node:test';
import assert from 'node:assert/strict';
import { NAME_MAX, tidy } from '../src/lib/useCaseRename.js';

test('REQ-453: a renamed use case name is one tidy line of at most the width the box allows', () => {
  assert.equal(NAME_MAX, 200);
  assert.equal(tidy('  a \n b  '), 'a b');
  assert.equal(tidy('x'.repeat(500)).length, 200);
  assert.equal(tidy(`${'x'.repeat(199)} yyyy`), 'x'.repeat(199));
});
