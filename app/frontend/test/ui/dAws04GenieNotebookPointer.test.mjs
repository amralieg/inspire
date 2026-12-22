import test from 'node:test';
import assert from 'node:assert/strict';
import { genieNotebookPointer } from '../../src/lib/implementWizard.js';

test('D-aws-04 with Genie Code on, the Build step points to the Launch notebook route', () => {
  assert.match(genieNotebookPointer({ genie_code: { available: true } }), /Launch/);
  assert.equal(genieNotebookPointer({ genie_code: { available: false } }), null);
  assert.equal(genieNotebookPointer(null), null);
});
