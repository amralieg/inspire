import test from 'node:test';
import assert from 'node:assert/strict';
import { splitTechnical } from '../src/plainText.js';

test('REQ-041: an owner email after a colon becomes your data owner', () => {
  const r = splitTechnical('PERMISSION_DENIED: User does not have SELECT on Table main.s.t. Owner: jane.doe@corp.com');
  assert.ok(!/@/.test(r.plain));
  assert.match(r.plain, /your data owner/);
  assert.deepEqual(r.details, ['PERMISSION_DENIED']);
});

test('REQ-041: a refusal with no code still hides the owner email', () => {
  const r = splitTechnical('Permission denied: not allowed to read main.s.t; contact owner jane@corp.com');
  assert.ok(!/@/.test(r.plain));
});

test('REQ-041: text with no owner is kept', () => {
  assert.equal(splitTechnical('Nothing changed').plain, 'Nothing changed');
});
