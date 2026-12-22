import test from 'node:test';
import assert from 'node:assert/strict';
import { noticeText } from '../../src/lib/implementWizard.js';

test('REQ-370 notices from several messages read as whole sentences', () => {
  assert.equal(
    noticeText('The result table moved', ['Two tables were busy', 'One was kept.']),
    'The result table moved. Two tables were busy. One was kept.',
  );
  assert.equal(noticeText('', undefined, ['A warning']), 'A warning.');
  assert.equal(noticeText([]), '');
});
