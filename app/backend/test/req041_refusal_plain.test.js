const test = require('node:test');
const assert = require('node:assert/strict');
const { apiRefusalText, platformReasonOf } = require('../lib/apiRefusal');

// REQ-041: a refusal is one plain sentence; the code word, a GRANT statement and an owner's email stay out of it.
const RAW = JSON.stringify({
  error_code: 'PERMISSION_DENIED',
  message: '[PERMISSION_DENIED] User does not have SELECT on Table a.b.c. Contact the owner (jane.doe@example.com) or run GRANT SELECT ON TABLE a.b.c TO x',
});

test('REQ-041 must-fail: the refusal sentence carries no PERMISSION_DENIED, GRANT or email, and names "your data owner"', () => {
  const text = apiRefusalText('read the table', 403, RAW);
  assert.doesNotMatch(text, /PERMISSION_DENIED|GRANT|@/);
  assert.match(text, /your data owner/);
  assert.match(text, /does not have SELECT on Table a\.b\.c/);
});

test('REQ-041 must-fail: a bare email in a reason becomes "your data owner"', () => {
  assert.doesNotMatch(platformReasonOf('Ask jane.doe@example.com for access'), /@/);
  assert.match(platformReasonOf('Ask jane.doe@example.com for access'), /Ask your data owner for access/);
});

test('REQ-041 must-keep: a reason without a code word, GRANT or email is unchanged', () => {
  assert.equal(platformReasonOf('{"message":"Cluster configuration is invalid for this workspace."}'), 'Cluster configuration is invalid for this workspace');
  assert.equal(platformReasonOf('plain text reason'), 'plain text reason');
});

test('REQ-041 must-keep: a lowercase "grant" in the plain sentence is kept; only the GRANT statement is cut', () => {
  const text = platformReasonOf('Ask the owner to grant you access, or run GRANT SELECT ON TABLE a.b.c TO x');
  assert.match(text, /grant you access/);
  assert.doesNotMatch(text, /GRANT SELECT/);
});
