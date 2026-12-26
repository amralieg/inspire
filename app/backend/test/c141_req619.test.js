const test = require('node:test');
const assert = require('node:assert/strict');
const { buildDiagnostics } = require('../lib/buildDiagnostics');

test('REQ-619: a run with hundreds of errors still gives a Report issue text of a readable size', () => {
  const feed = Array.from({ length: 600 }, (_, i) => ({ kind: 'error', text: `use case ${i} failed with a unique problem ${i}` }));
  const out = buildDiagnostics({ steps: [], feed }, {});
  const text = typeof out === 'string' ? out : out.text;
  const lines = text.split('\n').filter((l) => l.startsWith('- Genie:'));
  assert.equal(lines.length, 50);
  assert.match(text, /Errors \(600, first 50 shown\)/);
});
