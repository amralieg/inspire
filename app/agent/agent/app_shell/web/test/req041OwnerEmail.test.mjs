import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitTechnical } from '../src/plainText.js';

const TABLE = 'User does not have SELECT on Table a.b.c.';

test('REQ-041: an owner email in a refusal reads "your data owner" and moves to Details', () => {
  for (const tail of ['Ask jane.doe@example.com for access', 'The table is owned by jane.doe@example.com.', 'Contact the schema owner: jane.doe@example.com']) {
    const { plain, details } = splitTechnical(`[PERMISSION_DENIED] ${TABLE} ${tail}`);
    assert.doesNotMatch(plain, /@|PERMISSION_DENIED/, plain);
    assert.match(plain, /your data owner/, plain);
    assert.ok(details.includes('jane.doe@example.com'), JSON.stringify(details));
  }
});

test('REQ-041: text that is not a refusal keeps its email', () => {
  assert.equal(splitTechnical('Send the report to jane.doe@example.com').plain, 'Send the report to jane.doe@example.com');
});

test('REQ-041: an owner email after a colon becomes your data owner', () => {
  const r = splitTechnical('PERMISSION_DENIED: User does not have SELECT on Table main.s.t. Owner: jane.doe@corp.com');
  assert.ok(!/@/.test(r.plain));
  assert.match(r.plain, /your data owner/);
});

test('REQ-041: a refusal with no code still hides the owner email', () => {
  const r = splitTechnical('Permission denied: not allowed to read main.s.t; contact owner jane@corp.com');
  assert.ok(!/@/.test(r.plain));
});
