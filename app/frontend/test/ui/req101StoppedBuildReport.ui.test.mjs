import test from 'node:test';
import assert from 'node:assert/strict';
import { failureChoices, stoppedChoices } from '../../src/lib/implementWizard.js';

const NB = 'https://ws.example.com/#workspace/Users/someone/inspire/AI01-UC01';

test('REQ-101: a stopped build offers Report this failure next to Build it without the App', () => {
  const ids = stoppedChoices({ notebookUrl: NB }).map((c) => c.id);
  assert.deepEqual(ids, ['notebook', 'report']);
});

test('REQ-101: a stopped and a failed build share the same notebook and report choices', () => {
  const failed = failureChoices({}, { notebookUrl: NB });
  const stopped = stoppedChoices({ notebookUrl: NB });
  for (const id of ['notebook', 'report']) {
    assert.deepEqual(stopped.find((c) => c.id === id), failed.find((c) => c.id === id), id);
  }
  assert.equal(stopped.find((c) => c.id === 'notebook').url, NB);
});
