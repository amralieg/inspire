import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('D-aws-04 stays out until the owner decides: no Genie notebook pointer in the wizard', () => {
  assert.doesNotMatch(read('../../src/lib/implementWizard.js'), /genieNotebookPointer|GENIE_NOTEBOOK_POINTER/);
  assert.doesNotMatch(read('../../src/pages/ImplementWizard.jsx'), /genieNotebookPointer|data-notebook-pointer/);
});
